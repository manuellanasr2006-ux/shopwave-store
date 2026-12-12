# ShopWave Store

A responsive React + React Bootstrap e-commerce frontend using DummyJSON.

## Features
- DummyJSON login and authenticated session persistence
- Customer shopping: product browsing, search, category filter, sorting, pagination, details, favorites and cart
- Admin dashboard: product create/update/delete, user listing and cart listing
- Responsive layout for desktop, tablet and mobile
- Local storage for the demo cart, favorites and signed-in session

## Run locally
1. Install Node.js (LTS).
2. Open this folder in VS Code.
3. Open Terminal in VS Code.
4. Run:
   ```bash
   npm install
   npm run dev
   ```
5. Open the local URL printed by Vite (usually http://localhost:5173).

## Demo admin login
DummyJSON demo account:
- Username: `emilys`
- Password: `emilyspass`

For this frontend demonstration, DummyJSON user ID 1 is assigned the Admin view. Other successfully authenticated DummyJSON accounts are treated as customers. This is a frontend demonstration rule, NOT secure role-based authorization. A real production system must enforce roles on a backend.

## API behavior / important limitations
The project uses DummyJSON only. DummyJSON is a demo API: write operations such as adding, updating and deleting products return simulated results and do not permanently change the remote dataset. The UI updates locally for the current session. Checkout is a demonstration and does not collect payment details or charge a card. Registration is not included because the specification describes it as a mock flow; login is implemented.

## Deploy and open on phone
1. Push this project to a GitHub repository.
2. Import that repository into Vercel and deploy with the default Vite settings.
3. Open the Vercel URL on your phone.
4. For local testing on the same Wi-Fi, run `npm run dev -- --host 0.0.0.0` and open the Network URL Vite prints on your phone. Your computer firewall may need to allow the connection.

## Tech stack
React, Vite, React Bootstrap, Bootstrap Icons, React Router, DummyJSON API.
