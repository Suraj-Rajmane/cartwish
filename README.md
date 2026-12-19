# Cartwish – E-commerce Application

Cartwish is an e-commerce backend application built with **Node.js, Express.js and MongoDB**. It provides REST APIs for user authentication, product and category management, shopping-cart operations and order management. The project also includes social login and payment-gateway integrations.

## Tech Stack

- **Runtime:** Node.js
- **Backend:** Express.js
- **Database:** MongoDB
- **Authentication:** JWT, Google OAuth 2.0, Facebook OAuth 2.0
- **File uploads:** Multer
- **Payments:** Razorpay, PayPal
- **API testing:** Postman

## Features

### Authentication and user management

- User registration and login.
- JWT-based authentication for protected routes.
- Access-token refresh and logout endpoints.
- Google and Facebook OAuth 2.0 social login.
- Role-based access control for admin and customer roles.

### Products and categories

- Create, retrieve and delete products.
- Create and retrieve product categories.
- Upload product images and category icons using Multer.
- Product listing with search, category filtering and pagination.
- Product suggestions based on a search term.
- MongoDB aggregation queries for data retrieval.

### Shopping cart

- Add products to the authenticated user's cart.
- Increase or decrease product quantities.
- Remove products from the cart.
- Retrieve the current user's cart.

### Orders and payments

- Retrieve order history.
- Update order status (admin operation).
- Razorpay and PayPal integration into the checkout/payment workflow.

## Project Structure

```text
cartwish/
├── config/
│   ├── passport.js
│   └── paypal.js
├── logs/
│   ├── errors.log
│   └── mylogs.log
├── middlewares/
│   ├── auth.js
│   ├── checkAdmin.js
│   ├── checkRole.js
│   └── checkSeller.js
├── models/
├── routes/
│   ├── auth.js
│   ├── cart.js
│   ├── category.js
│   ├── orders.js
│   ├── product.js
│   └── users.js
├── uploads/
│   ├── category/
│   └── products/
├── .env
├── .gitattributes
├── .gitignore
├── hashpass.js
├── index.js
├── package-lock.json
├── package.json
├── paypalTesting.html
└── razorpay_frontend_template.html
```

## API Overview

The included Postman collection documents the following local API requests. Its base URL is `http://localhost:3000`.

| Area       | Method   | Endpoint                           | Purpose                          |
| ---------- | -------- | ---------------------------------- | -------------------------------- |
| Users      | `POST`   | `/api/user`                        | Register a user                  |
| Users      | `POST`   | `/api/user/login`                  | Log in                           |
| Users      | `GET`    | `/api/user`                        | Get the authenticated user       |
| Auth       | `POST`   | `/api/auth/refresh`                | Refresh an access token          |
| Auth       | `POST`   | `/api/auth/logout`                 | Log out                          |
| Categories | `POST`   | `/api/category`                    | Create a category                |
| Categories | `GET`    | `/api/category`                    | Get categories                   |
| Products   | `POST`   | `/api/products`                    | Create a product                 |
| Products   | `GET`    | `/api/products`                    | List, search and filter products |
| Products   | `GET`    | `/api/products/:productId`         | Get a product                    |
| Products   | `DELETE` | `/api/products/:productId`         | Delete a product                 |
| Products   | `GET`    | `/api/products/suggestions`        | Get product suggestions          |
| Cart       | `POST`   | `/api/cart/:productId`             | Add a product to the cart        |
| Cart       | `PATCH`  | `/api/cart/increase/:productId`    | Increase product quantity        |
| Cart       | `PATCH`  | `/api/cart/decrease/:productId`    | Decrease product quantity        |
| Cart       | `PATCH`  | `/api/cart/remove/:productId`      | Remove a product from the cart   |
| Cart       | `GET`    | `/api/cart/`                       | Get the user's cart              |
| Orders     | `GET`    | `/api/order/`                      | Get order history                |
| Orders     | `PATCH`  | `/api/order/order-status/:orderId` | Update order status              |

> The endpoint list above is based on the supplied Postman collection. OAuth and payment integrations are project features, but their specific endpoints are not documented in that collection.

## Getting Started

### Prerequisites

- Node.js and npm installed.
- MongoDB running locally or available through a hosted connection.
- Google and Facebook OAuth credentials (for social login).
- Razorpay and PayPal credentials (for payment testing).

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd cartwish
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root and add the configuration required by the application.

The following are illustrative placeholders. Use the exact variable names referenced by the application's source code:

```env
PORT=3000
MONGODB_URI=<your_mongodb_connection_string>

JWT_SECRET=<your_jwt_secret>
JWT_REFRESH_SECRET=<your_refresh_token_secret>

GOOGLE_CLIENT_ID=<your_google_client_id>
GOOGLE_CLIENT_SECRET=<your_google_client_secret>

FACEBOOK_APP_ID=<your_facebook_app_id>
FACEBOOK_APP_SECRET=<your_facebook_app_secret>

RAZORPAY_KEY_ID=<your_razorpay_key_id>
RAZORPAY_KEY_SECRET=<your_razorpay_key_secret>

PAYPAL_CLIENT_ID=<your_paypal_client_id>
PAYPAL_CLIENT_SECRET=<your_paypal_client_secret>
```

Check the application configuration files and authentication/payment modules for the exact environment-variable names and required values.

### 4. Start the application

From the project directory containing the application's `index.js` entry point:

```bash
node index.js
```

For development with Nodemon:

```bash
nodemon index.js
```

The supplied Postman collection uses port `3000` for local requests. Ensure the application is configured to listen on the port you use.

## Testing with Postman

1. Open Postman.
2. Import `cartwish.postman_collection.json` from this repository.
3. Start the application.
4. Register a user using `POST /api/user`, then log in using `POST /api/user/login`.
5. Set the bearer-token collection variables using the token returned by the login response.
6. Run the requests in the collection. Use an admin account for admin-protected operations.
7. For image-upload requests, select the relevant local image files in the `form-data` fields.

Some requests require a valid MongoDB document ID and an authenticated bearer token.

## Security Notes

- Do not commit `.env` files or expose database credentials, JWT secrets, OAuth secrets or payment-gateway keys.
- Keep real access and refresh tokens out of the Postman collection before publishing it.
- Replace local file paths in Postman requests with files available to the person importing the collection, or let users select their own files.
- Use test/sandbox credentials when testing payment integrations.
- Ensure uploaded files and generated logs are handled appropriately before publishing the repository.
