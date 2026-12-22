# Contributing

Base feature branches on develop. Open a pull request into develop and promote reviewed changes to main. Use Node 24, npm ci and npx prisma generate. Check npm run lint, npm run typecheck, npm test and npm run build. Use npx prettier --write on edited TypeScript and CSS files.

Write database changes as new Prisma migrations. Exercise changes against a disposable database and preserve ownership predicates. Test denial paths as well as success. Never commit .env files, provider responses, private screenshots, real identifiers, tokens or academic documents. Use synthetic fixtures and keep Classroom permissions read-only.
