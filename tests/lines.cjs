// Run after compiling src/core/divination.ts to CommonJS in a temporary directory.
const assert = require("node:assert/strict");
const { performLine, performChange } = require(require("node:path").resolve(process.argv[2]));
const counts = {6: 0, 7: 0, 8: 0, 9: 0};
for (let a = 1; a <= 4; ++a) {
  for (let b = 1; b <= 4; ++b) {
    for (let c = 1; c <= 4; ++c) {
      const result = performLine(0, [a, b, c]);
      let before = 49;
      for (const choice of [a, b, c]) {
        const step = performChange(before, choice);
        assert.equal(step.totalBefore, before);
        assert.equal(step.leftCount + step.rightCount, before);
        assert.equal(step.totalAfter, before - 1 - step.leftRemainder - step.rightRemainder);
        assert.equal(step.totalAfter % 4, 0);
        before = step.totalAfter;
      }
      assert.equal(result.value, before / 4);
      assert.equal(result.isChanging, result.value === 6 || result.value === 9);
      counts[result.value]++;
    }
  }
}
assert.deepEqual(counts, {6: 4, 7: 20, 8: 28, 9: 12});
console.log("64 paths passed", counts);
