import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const configUrl = new URL("../config.ts", import.meta.url).href;
const graphUrl = new URL("../src/store/graph.ts", import.meta.url).href;
const root = path.dirname(fileURLToPath(new URL("../config.ts", import.meta.url)));

test("LH_DATA_DIR directs graph writes to the configured disposable directory", () => {
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "lh-data-directory-"));
	try {
		const data = path.join(scratch, "external data");
		const script = `
			const { PATHS } = await import(${JSON.stringify(configUrl)});
			const { graphStore } = await import(${JSON.stringify(graphUrl)});
			if (PATHS.data !== ${JSON.stringify(data)}) throw new Error("Wrong data root");
			graphStore.appendCheckpoint({ chatId: "test-chat", foldedAt: "2026-01-01T00:00:00Z" });
		`;
		const result = spawnSync(process.execPath, ["--input-type=module", "--eval", script], {
			env: { ...process.env, LH_DATA_DIR: data }, encoding: "utf8",
		});
		assert.equal(result.status, 0, result.stderr);
		const checkpoint = fs.readFileSync(path.join(data, "graph", "sessions.jsonl"), "utf8");
		assert.deepEqual(JSON.parse(checkpoint.trim()), { chatId: "test-chat", foldedAt: "2026-01-01T00:00:00Z" });
	} finally {
		fs.rmSync(scratch, { recursive: true, force: true });
	}
});

test("an unset LH_DATA_DIR retains the repository data default", () => {
	const env = { ...process.env };
	delete env.LH_DATA_DIR;
	const script = `const { PATHS } = await import(${JSON.stringify(configUrl)}); console.log(PATHS.data);`;
	const result = spawnSync(process.execPath, ["--input-type=module", "--eval", script], { env, encoding: "utf8" });
	assert.equal(result.status, 0, result.stderr);
	assert.equal(result.stdout.trim(), path.join(root, "data"));
});
