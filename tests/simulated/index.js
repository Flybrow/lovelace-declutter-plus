"use strict";
// Home Assistant simulé, dans Node : voir tests/README.md
module.exports = Object.assign(
  {},
  require("./tools"),
  require("./fixtures"),
  require("./suite"),
  require("./server"),
  require("./client"),
  require("./user"),
  require("./extensions"),
  require("./plugin")
);
