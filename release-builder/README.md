# SmartDriveSuite Release Builder

This folder creates versioned Windows customer releases from the development
repository. Generated releases are written to `customer-releases/`, which is
ignored by Git.

## Build A Customer Release

Run from the repository root:

```powershell
.\release-builder\Build-CustomerRelease.ps1 `
  -CustomerName "Example Driving School" `
  -CustomerCode "example" `
  -Version "1.0.0" `
  -DatabaseSchemaPath "C:\secure\smartdrive-schema.sql" `
  -SeedDataPath "C:\secure\smartdrive-product-data.sql" `
  -ProductAssetsPath "C:\secure\smartdrive-question-images" `
  -IncludePortablePostgres `
  -IncludeClientTestApp
```

The result is:

```text
customer-releases/
  SmartDriveSuite-example-v1.0.0/
  SmartDriveSuite-example-v1.0.0.zip
```

## Build Options

- `CustomerName`: customer-facing business name.
- `CustomerCode`: short identifier using letters, numbers, `_`, or `-`.
- `Version`: release version included in the folder and `VERSION` file.
- `DatabaseSchemaPath`: clean schema-only SQL export.
- `SeedDataPath`: optional product-owned seed data, such as questions.
- `ProductAssetsPath`: curated product-owned images to place in `uploads/`.
- `IncludePortablePostgres`: copies the existing `portable-bundle/postgres`.
- `IncludeClientTestApp`: builds and includes the learner web client.
- `IncludeAuditTool`: includes the question audit tool.
- `SkipBuild`: reuses existing executable and frontend build outputs.
- `AllowMissingSchema`: permits an incomplete internal validation package.

`DatabaseSchemaPath` is required unless `AllowMissingSchema` is supplied.
Packages built without a schema must not be delivered to customers.

## Database Exports

Create a schema-only export from a controlled development database:

```powershell
pg_dump -U postgres -d smartdrive -s --no-owner --no-privileges -f C:\secure\smartdrive-schema.sql
```

Product seed data should be exported separately. Never use a customer database
backup as another customer's seed data.

Do not pass the development `uploads/` directory without reviewing it first.
Use a curated product-assets folder so historical customer uploads are not
included in new installations.

## Release Contents

Each generated package contains:

- Packaged server executable
- Production admin frontend
- Optional learner client
- Customer-specific `.env` and random secrets
- Initial credential handoff file
- Database schema and optional seed data
- Install, start, stop, backup, and restore scripts
- Version metadata and SHA-256 file manifest

## Important

The generated `.env` and `INITIAL-CREDENTIALS.txt` contain secrets. Treat
customer ZIP files as confidential and use encrypted storage when transferring
them.
