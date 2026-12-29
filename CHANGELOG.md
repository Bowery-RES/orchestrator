# Changelog
All notable changes to this project will be documented in this file.


## [3.0.0]
### Changed
- Use native ES modules and drop the `esm` package, which crashes on Node 22 and later
- **Breaking:** Node versions without `require(esm)` support can no longer load the package with `require()`. The `orchestrator` command is unchanged

### Fixed
- `--gh divide` and `--gh merge` no longer require `docker-compose`, which current GitHub runners do not have


## [1.1.2] - Tue Oct 19
### Added
- feat(report): Export the executionTimeReprots per browser
- fix(path): orchestrator can accept relative paths


## [1.1.1] - Thu Sep 16
### Added
- feat(subdir): support the nested direction specs folders (#7).