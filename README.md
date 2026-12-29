# Live Link - https://campusbite-1-uohn.onrender.com

# CampusBite

CampusBite is a React + Express campus-cafe ordering demo with MongoDB persistence. It includes student accounts and order history, cafe-owner accounts restricted to one assigned cafe, dietary menu filters, a basket, pickup tokens, a live lunch queue, and cafe-scoped raw-material inventory.

## Run locally

1. Install Node.js 20+ and MongoDB Community Server (or use a MongoDB connection string).
2. Install dependencies:

   ```sh
   npm install
   ```

3. Configure `.env` in the project root. For MongoDB Atlas:
   - In Atlas, create a database user and allow your current IP under **Security → Network Access**.
   - Open **Connect → Drivers** for your cluster and copy its connection string.
   - Set `MONGODB_URI` to that URI, replacing `<password>` with the database user's password and adding `/campusbite` before the query string if needed. URL-encode special characters in the password.
   - Set a private `JWT_SECRET` and `ADMIN_INVITE_CODE`. Keep `.env` private and never share the Atlas URI.
4. Start the API and React development server:

   ```sh
   npm run dev
   ```

5. Open <http://localhost:5173>. The API runs on <http://localhost:5000>.

Check <http://localhost:5000/api/health>; a connected database reports `"database":"connected"`. If the browser says Atlas is not connected, confirm the URI, database user's password and Atlas IP access list, then restart the API.

The API seeds 72 menu items (six vegetarian, six non-vegetarian and six vegan per cafe) and starter inventory for each cafe when it connects to MongoDB. Public menu browsing remains available if MongoDB is stopped; account registration, sign-in, password changes, inventory changes and order submission require the database.

## Checkout and UPI setup

- Checkout accepts **Cash on delivery** or **Online pay**. Online pay offers a generated UPI QR and a standard `upi://pay` app link, both with the cafe's merchant VPA and exact server-calculated order total.
- Set each cafe's real merchant VPA in `UPI_ID_CRAVING_CORNER`, `UPI_ID_FOOD_ADDA`, `UPI_ID_SNACK_POT_CAFE`, and `UPI_ID_HUNGER_HUB`. These are public payment addresses, not passwords. Never use a placeholder VPA for real payments.
- `SAVE10` applies a 10% food-total discount. The backend validates the code and recalculates the discount and total before creating the order.
- This direct UPI QR/intent flow does not provide automatic bank-payment verification. Online orders stay in **Awaiting payment verification** and are not prepared until the cafe owner independently confirms the transfer in the merchant account. For automatic verification and refunds, integrate a payment provider with signed server-side webhooks.

## Roles

- Students can register, browse all cafes, place pickup orders, see order history and update their password.
- Cafe owners register with a private invite code and select one cafe. Their dashboard only shows orders for that cafe.

The cafe-owner invite code is a basic registration gate for this demonstration, not a substitute for a production owner-verification process.

The support email addresses and telephone number in the footer are example contact details; replace them with your campus's real support channels before launch.
