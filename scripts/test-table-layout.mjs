import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

function loadLayoutModule() {
  const filePath = path.resolve("src/lib/hokm/tableLayout.ts");
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2019,
    },
  });

  const context = {
    exports: {},
    module: { exports: {} },
    require,
    console,
  };

  vm.runInNewContext(transpiled.outputText, context, { filename: filePath });
  return context.module.exports;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function runTests() {
  const {
    getHandFanLayout,
    getTrickCardPosition,
    TABLE_CENTER,
  } = loadLayoutModule();

  const WIDTH = 800;
  const HEIGHT = 450;

  // 1) Hand-Layout gibt 13 Positionen zurück
  const layouts = getHandFanLayout(13);
  assert(Array.isArray(layouts), "getHandFanLayout(13) should return an array");
  assert(layouts.length === 13, "getHandFanLayout(13) should return 13 entries");

  // 2) Positionen sind in aufsteigender x-Reihenfolge
  for (let i = 1; i < layouts.length; i++) {
    assert(
      layouts[i].x > layouts[i - 1].x,
      `layout x positions should be strictly increasing at index ${i}`
    );
  }

  // 3) Rotation ist fächerförmig (links negativer, rechts positiver)
  const firstRot = layouts[0].rotation;
  const lastRot = layouts[layouts.length - 1].rotation;
  assert(firstRot < 0, "left-most card rotation should be negative");
  assert(lastRot > 0, "right-most card rotation should be positive");
  assert(
    lastRot > firstRot,
    "rotation should increase from left to right (fan shape)"
  );

  // 4) Trick-Slots sind innerhalb des Canvas-Bereichs
  for (let seat = 0; seat < 4; seat++) {
    const pos = getTrickCardPosition(seat);
    assert(
      pos.x >= 0 && pos.x <= WIDTH,
      `trick slot x for seat ${seat} should be within canvas`
    );
    assert(
      pos.y >= 0 && pos.y <= HEIGHT,
      `trick slot y for seat ${seat} should be within canvas`
    );
  }

  // TABLE_CENTER sanity check
  assert(
    TABLE_CENTER.x >= 0 && TABLE_CENTER.x <= WIDTH,
    "TABLE_CENTER.x should be within canvas"
  );
  assert(
    TABLE_CENTER.y >= 0 && TABLE_CENTER.y <= HEIGHT,
    "TABLE_CENTER.y should be within canvas"
  );

  console.log("All table layout tests passed.");
}

try {
  runTests();
} catch (err) {
  console.error(String(err));
  process.exitCode = 1;
}

