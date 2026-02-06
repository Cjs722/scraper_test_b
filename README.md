# Steel Playwright Scraper

This project is a Node.js + TypeScript scraper using Steel browser sessions with Playwright.

---

## Objective

Automate the following workflow:

1. Open the target website
2. Click Address Lookup
3. Search for address "100 Main St"
4. Expand the Cases section
5. Open "Junk Vehicles [ + Case 19-03802 ]"
6. Log update rows containing:

- Case Archived on 10/11/2019 at 8:15 AM
- Case Started on 07/25/2019 at 9:30 AM

---

## Tech Stack

- Node.js
- TypeScript
- Playwright
- Steel SDK

---

## Setup

Install dependencies:

npm install

---

## Environment Variables

Create a file named `.env` in the root of the project and add:

STEEL_API_KEY=your_api_key_here
TARGET_URL=https://target-site-url

A template is provided in `.env.example`.

---

## Run

Development:

npm start



Debug mode (saves screenshots):

DEBUG=1 npm run start:debug



Build compiled output:

npm run build



Run compiled version:

npm run start:dist

---

## Notes

- Uses Steel remote browser sessions.
- Designed for SPA navigation (no full page reload assumptions).
- Uses DOM-based s
::contentReference[oaicite:0]{index=0}
