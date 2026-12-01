# Changelog

All notable changes to the KurssiKone browser extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- The extension is built with pnpm and Node.js 24 instead of npm and Node.js 20, with no change in behaviour

## [3.4.0] - 2026-09-30

### Added

- "Copied to clipboard!" confirmation when copying a new user ID
- Adding reactions on reviews
- "Write a Review" buttons in the "Latest completed credits" widget on the Sisu front page

### Changed

- Reviews are now sorted better
- Failed requests now show an error instead of silently discarding a written review
- Creating an account or switching to an existing user ID now shows an error if the request fails

## [3.3.0] - 2026-08-31

### Added

- Support for the Finnish language

### Changed

- Fixed bug where tabs showed up in wrong part of the UI

## [3.2.0] - 2026-08-02

### Added

- Created proper icon/logo for KurssiKone
- Added logo in KurssiKone tabs to signify they are not native to Sisu

## [3.1.1] - 2026-08-01

### Changed

- Fixed "Reviews" & "Exams" tabs not loading correctly inside nested modals
- Improved UI and UX for new users

## [3.1.0] - 2026-07-02

### Added

- Made it possible to hide the custom Timeline view
- Add disclaimer to custom timeline view

### Changed

- Changed how score summaries are displayed, got rid of old rounded scores
- Fixed some bugs and UI issues with the custom timeline view
- Made scoring be 1-5 instead of 0-5

## [3.0.1] - 2026-07-02

### Changed

- Fixed "Reviews and "Exams" tabs not rendering for new "Structure of studies" view modals

## [3.0.0] - 2026-07-02

### Added

- New backend server (that actually works)
- Exam support through Tenttiarkisto

## [2.0.0] - 2026-04-12

### Added

- Custom timeline editor
- More text fields to reviews

### Changed

- Removed "difficulty" aspect of score

## [1.0.3] - 2024-09-14

### Added

- Option to add responsible teacher and year to review
- Placeholder hint text to review fields
- Explanations to course review scores

## [1.0.2] - 2024-09-06

### Changed

- Removed unnecessary permissions
- Changed description
- Changed how course codes are handled internally
