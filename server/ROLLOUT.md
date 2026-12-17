# Spacia backend rollout

Run the commands in this file from the server directory. Do not paste credentials into chat, source control or command arguments.

## Before deploying

- Use MongoDB Atlas or a replica set. Reservation and fee updates use multi-document transactions.
- Verify MONGO_URI and JWT_SECRET in Render. A missing JWT_SECRET stops startup. Keep the current signing key unless rotation is intended. Replacing it signs everyone out.
- Rotate the previously exposed Atlas credential through a replacement database user with equivalent application permissions. Update every deployment using that account, verify authentication and database access, then retire the old credential.
- Check CLIENT_URL has the canonical frontend first. Vercel should set NEXT_PUBLIC_API_URL to https://spacia-api-1.onrender.com/api.
- Confirm PAYSTACK_SECRET_KEY is in test mode for staging. Configure the webhook at /api/payments/webhook on the API host. The handler expects the x-paystack-signature header signed with the matching secret key.
- Record the current release and take a database backup before rollout. Coordinate the frontend and API changes. Older clients can mislabel pending refunds.
- Run npm run build. Set SPACIA_TEST_MONGOD to the full path of a local mongod executable and run npm test. The integration test starts its own temporary replica set. Without this variable only the isolated tests run.

## Existing accounts and transactions

- Run npm run audit:settlements with a read-only database connection. Keep the output private. Cross-check old processing records, refunds, payouts and room inventory with the provider. Old ambiguous attempts need manual reconciliation. Do not generate a replacement reference until the previous transfer or refund is definitively resolved.
- For each confirmed affected seed or admin account, supply ROTATE_EMAIL, ROTATE_ROLE and a unique ROTATE_PASSWORD via a secure environment. Run npm run rotate:account once per affected user. This changes that password, removes outstanding password resets and invalidates existing sessions on the new API. Clear those variables afterward. The create-admin script does not rotate existing accounts.
- Review active listings with fewer than five distinct photos or unverified owners. They will disappear from public discovery until corrected. Recheck old proof badges manually where the listing history is uncertain.

## Staging acceptance

1. Check /api/health and complete signup, login, password reset, old-session rejection and login again.
2. Save a draft, verify the agent, publish with five photos and a test listing fee. Confirm a material edit removes the old proof and visit badges.
3. Complete test deposits for the last room, confirm one hold, check the competing refund and verify the final result against Paystack. Repeat callbacks and confirm inventory is unchanged.
4. Confirm move-in and confirm a single payout. Check queued and failed states against the dashboard. Test mode may finish transfers immediately, so also run the automated timeout tests.
5. Monitor logs for deferred reconciliation. The worker runs while the API is awake. It checks recent unpaid checkouts for 24 hours and unresolved new settlement attempts until resolved. Late successful charges still use the webhook. Investigate persistent errors, missing references and refunds requiring bank details manually.
6. Enable real payments only after matching the provider records and completing the above checks. No production credentials or active transactions are changed by building or running the automated tests.
