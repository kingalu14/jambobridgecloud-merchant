# JamboBridge Merchant Portal

This is the merchant-facing Next.js application. It shares the backend in
`../api` with the buyer marketplace and future consumer-facing apps.

## Run locally

Start the API and PostgreSQL first, then run:

```powershell
npm install
npm run dev
```

The merchant portal runs at <http://localhost:3000> and uses
`http://localhost:3003` as its default API address. Configure
`NEXT_PUBLIC_API_URL` in `.env.local` to use a different API origin.

## Logistics handoff

After an order is fully paid, move it to `PROCESSING` when preparation begins.
Once the logistics team has created a shipment, added package details, and
started merchant preparation, open the order details and select **Mark ready for
pickup**. The API updates the prepared shipments and records the merchant user
who confirmed readiness; logistics can then arrange collection. Merchants do not
manually set an order to `SHIPPED` or `DELIVERED`: the API advances those
summary statuses from shipment tracking after the complete order quantity has
been picked up and delivered.

## Docker deployment

The Dockerfile builds a standalone production image and defaults its public API
URLs to `https://api.jambobridge.cloud`. These `NEXT_PUBLIC_*` values are
embedded during the build; set Docker build arguments with the same names if
the deployment uses a different API origin. `.env.local` is excluded from the
Docker build context.

See the repository [README](../README.md) for the overall app layout and API
setup.
