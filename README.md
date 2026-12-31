# StockPilot

StockPilot is a MERN stack inventory management application built for the Frigga Cloud internship assessment.

## Features
- Create, view, update and delete products.
- Record purchases and sales.
- Update stock when a purchase or sale is recorded.
- Prevent sales when stock is insufficient.
- View a dashboard summary.

## Tech Stack
- Frontend: React and Vite
- Backend: Node.js and Express
- Database: MongoDB and Mongoose

## Testing

Run the transaction tests from the project root:

`npm --prefix server test`

All 3 tests passed. They verify that failed purchases and sales roll back stock changes and that sales cannot exceed available stock.

## Code0 Usage Log
- Used Code0 to review purchase and sale stock updates.
- Reviewed the changes to the purchase and sale controllers.
- Checked that stock updates and transaction records use MongoDB transactions.
- Ran the three transaction tests and verified that all passed.


### Original prompt

> Review how purchases and sales update product stock in StockPilot. Check for incorrect stock counts when a sale exceeds available stock or a request fails. Explain any issues and suggest fixes. Don’t change any files or read server/.env

### Code0 execution and verification
- Ran the existing plan using Run all on branch `code0/stock-atomic-stock-updates`.
- Code0 updated the purchase and sale controllers and added transaction tests.
- I reviewed the changes and ran `npm --prefix server test` on `main`.
- All 3 tests passed. They verified rollback after purchase and sale failures and confirmed that an oversized sale leaves stock unchanged.