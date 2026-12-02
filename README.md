This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Database

The app uses PostgreSQL through Prisma. Set `DATABASE_URL` in `.env.local` before
running database commands. If your runtime connection uses a pooler, set
`DIRECT_URL` to the direct connection string for Prisma migrations. Keep these
values private and do not commit them.

Account sessions are signed using `AUTH_SECRET`. Generate a random secret with
`openssl rand -base64 32`, then set the resulting value as `AUTH_SECRET` in
`.env.local` (or in the deployment environment). The secret must contain at
least 32 bytes and must never be committed.

```bash
npm install
npm run db:generate
npm run db:validate
npm run db:migrate
npm run db:seed
```

`db:migrate` creates or updates tables in the configured database. Confirm the
database target before running it. The seed command adds the sample users,
facilities, landmarks, and kost records.
The owner account and `Kost.ownerId` schema changes are in
`prisma/migrations/20261202090000_owner_accounts`; apply them with
`npm run db:migrate` only after confirming the configured database target.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
