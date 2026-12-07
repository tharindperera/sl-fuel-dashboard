"""Track the prices published in Lanka IOC's retail selling price section."""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import TypedDict

import requests
from bs4 import BeautifulSoup
from requests.adapters import HTTPAdapter
from urllib3.util import Retry

from scripts.config import DATA_DIR, MAX_VALID_PRICE_LKR, MIN_VALID_PRICE_LKR, REQUEST_TIMEOUT_SECONDS, SL_TZ
from scripts.kpis import write_json_atomic

SOURCE_URL = "https://www.lankaioc.com/our-product/"
OUTPUT_PATH = DATA_DIR / "lanka_ioc_prices.json"
SOURCE_UNAVAILABLE = 75
RETRYABLE_HTTP_CODES = (429, 500, 502, 503, 504)
PRODUCTS = {
    "lanka petrol 92": "petrol_92",
    "95 octane": "petrol_95",
    "xtra premium euro 3": "xtra_premium_euro_3",
    "lanka super diesel": "super_diesel",
    "lanka auto diesel": "auto_diesel",
    "xtra mile diesel": "xtra_mile_diesel",
    "xtra green": "xtra_green",
    "industrial diesel": "industrial_diesel",
}
PRICE_PATTERN = re.compile(r"Rs\.?\s*((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\.[0-9]{1,2})?)", re.I)
EFFECTIVE_PATTERN = re.compile(
    r"Effect(?:ive)? from:\s*(\d{1,2}-[a-z]+-\d{4})(?:\s+(12[.:]00\s+(?:Midnight|Noon)))?", re.I
)


class Quote(TypedDict):
    price_lkr: float
    effective_from_date: str
    effective_from_time: str | None


def parse_prices(html: bytes) -> dict[str, Quote]:
    soup = BeautifulSoup(html, "html.parser")
    heading = soup.find(string=lambda s: bool(s and s.strip() == "Retail Selling Prices"))
    section = heading.find_parent("section") if heading else None
    if section is None:
        raise ValueError("Lanka IOC retail selling price section was not found")

    quotes: dict[str, Quote] = {}
    for card in section.select(".card-feature"):
        name_node = card.select_one(".feature-card-top-text .text-large")
        price_node = card.select_one(".text-wrap-feature-card h4")
        date_node = card.select_one(".small-feature-card-style")
        if not (name_node and price_node and date_node):
            raise ValueError("Lanka IOC retail price card is missing its name, price, or effective date")

        name = " ".join(name_node.get_text(" ", strip=True).split())
        code = PRODUCTS.get(name.casefold())
        if code is None or code in quotes:
            raise ValueError(f"Unrecognized or duplicate Lanka IOC retail product: {name!r}")

        price_match = PRICE_PATTERN.fullmatch(price_node.get_text(" ", strip=True))
        price = float(price_match[1].replace(",", "")) if price_match else 0
        if not MIN_VALID_PRICE_LKR <= price <= MAX_VALID_PRICE_LKR:
            raise ValueError(f"Invalid Lanka IOC retail price for {name}")

        effective = EFFECTIVE_PATTERN.fullmatch(" ".join(date_node.get_text(" ", strip=True).split()))
        if not effective:
            raise ValueError(f"Invalid Lanka IOC effective date for {name}")
        try:
            effective_date = datetime.strptime(effective[1], "%d-%B-%Y").date().isoformat()
        except ValueError as error:
            raise ValueError(f"Invalid Lanka IOC calendar date for {name}: {effective[1]}") from error
        published_time = effective[2]
        effective_time = None
        if published_time:
            effective_time = "00:00" if published_time.lower().endswith("midnight") else "12:00"

        quotes[code] = {
            "price_lkr": price,
            "effective_from_date": effective_date,
            "effective_from_time": effective_time,
        }

    missing = set(PRODUCTS.values()) - quotes.keys()
    if missing:
        raise ValueError(f"Missing Lanka IOC retail prices: {', '.join(sorted(missing))}")
    return quotes


def record_snapshot(html: bytes, output: Path, checked_at: datetime) -> bool:
    """Record a full verified price list and retain every earlier observation."""
    quotes = parse_prices(html)
    now = checked_at.astimezone(SL_TZ).replace(microsecond=0)
    for code, quote in quotes.items():
        effective = f"{quote['effective_from_date']}T{quote['effective_from_time'] or '00:00'}"
        if datetime.fromisoformat(effective).replace(tzinfo=SL_TZ) > now:
            raise ValueError(f"Lanka IOC retail price for {code} is not yet effective")

    payload = {"source_url": SOURCE_URL, "last_checked_sl": now.isoformat(), "revisions": []}
    if output.exists():
        previous = json.loads(output.read_text(encoding="utf-8"))
        if previous["source_url"] != SOURCE_URL or not previous["revisions"]:
            raise ValueError("Invalid Lanka IOC price history")
        if now < datetime.fromisoformat(previous["last_checked_sl"]):
            raise ValueError("Lanka IOC observation precedes the last successful check")
        payload["revisions"] = previous["revisions"]

    revisions = payload["revisions"]
    latest = revisions[-1] if revisions else None
    changed = latest is None or latest["prices"] != quotes
    if latest:
        for code, quote in quotes.items():
            old = latest["prices"][code]
            old_start = (old["effective_from_date"], old["effective_from_time"] or "00:00")
            new_start = (quote["effective_from_date"], quote["effective_from_time"] or "00:00")
            if new_start < old_start:
                raise ValueError(f"Lanka IOC effective date moved backwards for {code}")
        if changed and now <= datetime.fromisoformat(latest["observed_at_sl"]):
            raise ValueError("Lanka IOC revision requires a later observation timestamp")

    if changed:
        revisions.append({"observed_at_sl": now.isoformat(), "prices": quotes})
    write_json_atomic(output, payload)
    return changed


def fetch_price_page() -> bytes:
    with requests.Session() as session:
        retries = Retry(total=2, backoff_factor=1, status_forcelist=RETRYABLE_HTTP_CODES, raise_on_status=False)
        session.mount(SOURCE_URL, HTTPAdapter(max_retries=retries))
        response = session.get(SOURCE_URL, timeout=REQUEST_TIMEOUT_SECONDS, headers={"Accept": "text/html"})
        response.raise_for_status()
        return response.content


def defer_price_check(reason: str) -> int:
    if OUTPUT_PATH.is_file():
        print(f"Lanka IOC refresh deferred ({reason}). The last verified prices and timestamp are preserved.", file=sys.stderr)
        return SOURCE_UNAVAILABLE
    print(f"Lanka IOC refresh failed ({reason}). No saved price history is available.", file=sys.stderr)
    return 1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-html", type=Path, metavar="FILE", help="Import a copy saved from the official price page.")
    parser.add_argument("--observed-at", type=datetime.fromisoformat, metavar="TIMESTAMP", help="ISO timestamp with a time zone when the page was saved.")
    args = parser.parse_args(argv)

    if args.from_html is not None:
        checked_at = args.observed_at
        if checked_at is None or checked_at.utcoffset() is None:
            parser.error("--from-html requires --observed-at with a time zone")
        if checked_at > datetime.now(SL_TZ):
            parser.error("--observed-at cannot be in the future")
        html = args.from_html.read_bytes()
    else:
        if args.observed_at is not None:
            parser.error("--observed-at is available only with --from-html")
        try:
            html = fetch_price_page()
        except requests.HTTPError as error:
            status = error.response.status_code if error.response is not None else None
            if status == 403 or status in RETRYABLE_HTTP_CODES:
                return defer_price_check(f"official source returned HTTP {status}")
            raise
        except (requests.ConnectionError, requests.Timeout) as error:
            return defer_price_check(f"connection to the official source failed: {error}")
        checked_at = datetime.now(SL_TZ)

    changed = record_snapshot(html, OUTPUT_PATH, checked_at)
    print("Recorded Lanka IOC prices." if changed else "Verified existing Lanka IOC prices.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
