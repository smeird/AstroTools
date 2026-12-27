// The planner's browser ephemeris is a zero-dependency JS module. Accept its
// reviewed addition only. Every other manifest/lock change needs a full release.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const [before, after, oldLock, lock] = process.argv.slice(2).map(read);
const pkg = "astronomy-engine";
const key = "node_modules/" + pkg;
const reviewed = {
  version: "2.1.19",
  resolved:
    "https://registry.npmjs.org/astronomy-engine/-/astronomy-engine-2.1.19.tgz",
  integrity:
    "sha512-8yWKNf7UeNbH458h3sAJ6ZgAjE5jTXp/mNNRFoC20j2SHwZIjAQeEsBB2Q3uCFRaTCCJRv33K2XhkhZQMXoX6w==",
  license: "MIT",
};
if (
  pkg in before.dependencies ||
  key in oldLock.packages ||
  pkg in oldLock.packages[""].dependencies
)
  process.exit(1);
before.dependencies[pkg] = reviewed.version;
oldLock.packages[""].dependencies[pkg] = reviewed.version;
oldLock.packages[key] = reviewed;
if (!isDeepStrictEqual(before, after) || !isDeepStrictEqual(oldLock, lock))
  process.exit(1);
