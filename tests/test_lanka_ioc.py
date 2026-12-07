import json
import unittest
from contextlib import redirect_stderr
from datetime import datetime
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import requests

from scripts.config import SL_TZ
from scripts.update_lanka_ioc import SOURCE_UNAVAILABLE, SOURCE_URL, main, parse_prices, record_snapshot


def retail_card(name: str, price: str, effective: str = "01-December-2026 12.00 Midnight") -> str:
    return f"""<div class="card-feature">
        <div class="feature-card-top-text"><div class="text-large">{name}</div></div>
        <div class="text-wrap-feature-card"><h4>{price}</h4></div>
        <div class="small-feature-card-style">Effect from: {effective}</div>
    </div>"""


def source_page(petrol_92: str = "Rs. 414.00", effective: str = "01-December-2026 12.00 Midnight") -> bytes:
    cards = [
        retail_card("Lanka Petrol 92", petrol_92, effective),
        retail_card("95 Octane", "Rs. 490.00"),
        retail_card("Xtra Premium Euro 3", "Rs. 470.00"),
        retail_card("Lanka Super Diesel", "Rs. 570.00"),
        retail_card("Lanka Auto Diesel", "Rs. 397.00"),
        retail_card("Xtra Mile Diesel", "Rs.515.00"),
        retail_card("Xtra Green", "Rs. 590.00"),
        retail_card("Industrial Diesel", "Rs. 520.00"),
    ]
    unrelated = retail_card("Lanka Petrol 92", "Rs. 9.00")
    return (f"<section>{unrelated}</section><section><div>Retail Selling Prices</div>" + "".join(cards) + "</section>").encode()


class LankaIocTests(unittest.TestCase):
    def test_access_denial_reports_deferred_check_and_preserves_prices(self):
        response = requests.Response()
        response.status_code = 403
        response.url = SOURCE_URL
        now = datetime(2026, 12, 6, 14, tzinfo=SL_TZ)

        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "prices.json"
            record_snapshot(source_page(), path, now)
            saved = path.read_bytes()
            errors = StringIO()

            with (
                patch("scripts.update_lanka_ioc.OUTPUT_PATH", path),
                patch("scripts.update_lanka_ioc.requests.Session") as session,
                redirect_stderr(errors),
            ):
                session.return_value.__enter__.return_value.get.return_value = response
                self.assertEqual(main([]), SOURCE_UNAVAILABLE)
                self.assertIn("HTTP 403", errors.getvalue())
                self.assertEqual(path.read_bytes(), saved)

                path.unlink()
                self.assertEqual(main([]), 1)
                self.assertIn("No saved price history", errors.getvalue())
                self.assertFalse(path.exists())

    def test_saved_page_import_uses_capture_time_for_verification(self):
        captured = "2026-12-06T14:30:00+05:30"
        with TemporaryDirectory() as tmp:
            output = Path(tmp) / "prices.json"
            html = Path(tmp) / "official.html"
            html.write_bytes(source_page())
            with (
                patch("scripts.update_lanka_ioc.OUTPUT_PATH", output),
                patch("scripts.update_lanka_ioc.fetch_price_page") as fetch,
                redirect_stderr(StringIO()),
            ):
                with self.assertRaises(SystemExit):
                    main(["--from-html", str(html), "--observed-at", "2026-12-06T14:30:00"])
                self.assertFalse(output.exists())
                self.assertEqual(main(["--from-html", str(html), "--observed-at", captured]), 0)
                fetch.assert_not_called()

            saved = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(saved["last_checked_sl"], captured)
            self.assertEqual(saved["revisions"][0]["observed_at_sl"], captured)

    def test_reads_official_card_format(self):
        prices = parse_prices(source_page())
        self.assertEqual(len(prices), 8)
        self.assertEqual(prices["petrol_92"], {
            "price_lkr": 414,
            "effective_from_date": "2026-12-01",
            "effective_from_time": "00:00",
        })
        self.assertEqual(prices["xtra_mile_diesel"]["price_lkr"], 515)
        self.assertIsNone(parse_prices(source_page(effective="1-December-2026"))["petrol_92"]["effective_from_time"])

    def test_keeps_baseline_records_revisions_and_skips_repeated_observations(self):
        def day(value: int) -> datetime:
            return datetime(2026, 12, value, 14, tzinfo=SL_TZ)

        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "prices.json"
            self.assertTrue(record_snapshot(source_page(), path, day(6)))
            self.assertFalse(record_snapshot(source_page(), path, day(7)))
            self.assertEqual(len(json.loads(path.read_text())["revisions"]), 1)
            revised = source_page("Rs. 410.25", "08-December-2026 12.00 Midnight")
            self.assertTrue(record_snapshot(revised, path, day(8)))
            self.assertFalse(record_snapshot(revised, path, day(9)))

            history = json.loads(path.read_text())
            self.assertEqual(history["last_checked_sl"], "2026-12-09T14:00:00+05:30")
            self.assertEqual([r["observed_at_sl"] for r in history["revisions"]], [day(6).isoformat(), day(8).isoformat()])
            self.assertEqual([r["prices"]["petrol_92"]["price_lkr"] for r in history["revisions"]], [414, 410.25])

            saved = path.read_bytes()
            with self.assertRaisesRegex(ValueError, "effective date moved backwards"):
                record_snapshot(source_page(), path, day(9))
            self.assertEqual(path.read_bytes(), saved)

    def test_leaves_last_verified_data_in_place_on_invalid_source(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "prices.json"
            now = datetime(2026, 12, 6, 14, tzinfo=SL_TZ)
            record_snapshot(source_page(), path, now)
            saved = path.read_bytes()
            cases = [
                (b"Access denied", "price section was not found"),
                (source_page().replace(retail_card("Industrial Diesel", "Rs. 520.00").encode(), b""), "Missing Lanka IOC retail prices"),
                (source_page().replace(b"Industrial Diesel", b"95 Octane"), "duplicate"),
                (source_page("Rs. 0"), "Invalid Lanka IOC retail price"),
                (source_page(effective="31-February-2026"), "Invalid Lanka IOC calendar date"),
                (source_page(effective="07-December-2026"), "not yet effective"),
            ]
            for page, error in cases:
                with self.subTest(error=error), self.assertRaisesRegex(ValueError, error):
                    record_snapshot(page, path, now)
                self.assertEqual(path.read_bytes(), saved)
