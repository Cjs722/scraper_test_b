# scraper_test

## Objective: Scrape Target Site

Build a Node.js (TypeScript) scraper that uses Steel sessions with Playwright to
collect specified data from a publicly available website. The goal is to prove
you can implement the concept end to end; optimizations can come later.

## Resources

- [Steel Playwright guide](https://docs.steel.dev/overview/guides/playwright-node)
- [Target site](http://public.mygov.us/tx_abilene)

## Instructions

Visit the target website using a Steel session driven by Playwright and perform
the following steps:

1. Click **Address Lookup** toward the bottom of the page.
2. Search for the address `100 Main St` and submit the form.
3. On the results page, expand the accordions and select **Junk Vehicles [ +
   Case 19-03802 ]**.
4. Print or log the update rows, ensuring the output contains:
   - `Case Archived on 10/11/2019 at 8:15 AM`
   - `Case Started on 07/25/2019 at 9:30 AM`

There is no strict deadline, but timely results are expected. Reach out if you
need clarification.

### Submission

Once you have completed the work, please create a pull request into this repo and tag Hunt (HuntBurdick) and Paige (paige-throck) as reviewers.
