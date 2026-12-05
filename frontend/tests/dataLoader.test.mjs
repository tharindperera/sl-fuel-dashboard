import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const repoRoot = new URL("../../", import.meta.url);
let server;
let loaders;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  loaders = await server.ssrLoadModule("/src/utils/dataLoader.ts");
});

after(async () => {
  await server?.close();
});

function readAsset(file) {
  return readFile(new URL(file, repoRoot), "utf8");
}

async function readJson(file) {
  return JSON.parse(await readAsset(file));
}

function mockAssets(context, replacements = {}) {
  context.mock.method(globalThis, "fetch", async (url) => {
    const file = new URL(url, "https://dashboard.invalid/").pathname.slice(1);
    return new Response(replacements[file] ?? await readAsset(file));
  });
}

test("accepts every checked-in dashboard dataset through the fetch functions", async (context) => {
  mockAssets(context);
  const [rates, archive, trends, aggregates, globalOil, status, intraday] = await Promise.all([
    loaders.fetchCurrentRates(),
    loaders.fetchArchiveBundle(),
    loaders.fetchTrendsKpis(),
    loaders.fetchAggregatedArchives(),
    loaders.fetchGlobalOilBundle(),
    loaders.fetchPipelineStatus(),
    loaders.fetchBrentIntraday(),
  ]);

  assert.ok(rates.categories["White Oil"].length);
  assert.ok(archive.rows.length);
  assert.ok(trends.chart_series.length);
  assert.ok(aggregates.monthly.months.length);
  assert.ok(aggregates.annual.years.length);
  assert.ok(globalOil.history.series.brent.length);
  assert.ok(status.last_run_sl);
  assert.ok(Array.isArray(intraday.points));
});

test("rejects numeric strings and impossible calendar dates, then accepts corrected rates", async (context) => {
  const file = "data/current_rates.json";
  const original = await readAsset(file);
  const malformed = JSON.parse(original);
  malformed.categories["White Oil"][0].price_lkr = "390";
  const replacements = { [file]: JSON.stringify(malformed) };
  mockAssets(context, replacements);

  await assert.rejects(loaders.fetchCurrentRates(), /current_rates\.json.*price_lkr.*finite number/);

  malformed.categories["White Oil"][0].price_lkr = 390;
  malformed.categories["White Oil"][0].effective_from_date = "2026-02-31";
  replacements[file] = JSON.stringify(malformed);
  await assert.rejects(loaders.fetchCurrentRates(), /effective_from_date.*YYYY-MM-DD/);

  replacements[file] = original;
  assert.ok((await loaders.fetchCurrentRates()).categories["White Oil"].length);
});

test("rejects malformed JSON and a rollover date inside a timestamp", async (context) => {
  const file = "data/pipeline_status.json";
  const replacements = { [file]: "<html>Missing file</html>" };
  mockAssets(context, replacements);
  await assert.rejects(loaders.fetchPipelineStatus(), /pipeline_status\.json.*valid JSON/);

  const status = await readJson(file);
  status.last_run_sl = "2026-02-31T11:50:00+05:30";
  replacements[file] = JSON.stringify(status);
  await assert.rejects(loaders.fetchPipelineStatus(), /last_run_sl.*ISO timestamp/);
});

test("accepts the archive date labels emitted after a price revision", async (context) => {
  const file = "data/pipeline_status.json";
  const status = await readJson(file);
  status.new_revisions_added = ["29.02.2024", "17.10.2022 (9.00 PM)"];
  const replacements = { [file]: JSON.stringify(status) };
  mockAssets(context, replacements);
  assert.deepEqual((await loaders.fetchPipelineStatus()).new_revisions_added, status.new_revisions_added);

  status.new_revisions_added = ["29.02.2026"];
  replacements[file] = JSON.stringify(status);
  await assert.rejects(loaders.fetchPipelineStatus(), /new_revisions_added\[0\].*DD\.MM\.YYYY/);
});

test("rejects invalid nested data in aggregate and oil charts", async (context) => {
  const aggregateFile = "data/monthly_aggregated.json";
  const aggregate = await readJson(aggregateFile);
  aggregate.months[0].month = "2026-13";

  const historyFile = "data/brent_history.json";
  const history = await readJson(historyFile);
  history.series.brent[1].time = history.series.brent[0].time;
  mockAssets(context, { [aggregateFile]: JSON.stringify(aggregate), [historyFile]: JSON.stringify(history) });

  await assert.rejects(loaders.fetchAggregatedArchives(), /months\[0\]\.month.*YYYY-MM/);
  await assert.rejects(loaders.fetchGlobalOilBundle(), /series\["brent"\]\[1\].*later than the previous entry/);
});

test("accepts historical null prices and oil data without newer provisional fields", async (context) => {
  const kpisFile = "data/global_oil_kpis.json";
  const kpis = await readJson(kpisFile);
  delete kpis.has_provisional_data;
  for (const item of [kpis, ...kpis.comparison_table]) {
    delete item.official_latest_date;
    delete item.provisional_source;
    delete item.is_provisional;
  }
  const historyFile = "data/brent_history.json";
  const history = await readJson(historyFile);
  delete history.official_latest_dates;
  history.series.wti[0].value = -37.63;

  mockAssets(context, { [kpisFile]: JSON.stringify(kpis), [historyFile]: JSON.stringify(history) });
  const [globalOil, trends] = await Promise.all([loaders.fetchGlobalOilBundle(), loaders.fetchTrendsKpis()]);
  assert.equal(globalOil.history.series.wti[0].value, -37.63);
  assert.ok(trends.chart_series.some((point) => Object.values(point.prices).includes(null)));
});
