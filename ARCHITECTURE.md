# Architecture

EROOM is a Vite React single-page application. Route views use `React.lazy` so page code can be split independently. Native browser history provides navigation without a router dependency.

## Structure

- `src/pages`: route-level experiences
- `src/components`: navigation and performance dashboard
- `src/utils`: measurement and reduction calculations
- `src/types`: measurement data contracts

## Data flow

Navigation updates the URL and active route. After route settling, the performance utility reads browser timing entries and stores the measurement in application state. The dashboard derives PASS, FAIL or INSUFFICIENT DATA without fabricated values.
