# Kaushal Vastralaya ERP update

## Voucher centre
- Payment voucher tab now uses an explicit, validated tab map and direct button listeners.
- Payment voucher opens from the Voucher Centre and keyboard shortcut Ctrl+2.
- Supplier picker cards show supplier name, payable balance, and advance/settled state.
- Party book now shows colour-coded Customer receivables and Supplier payables.
- Payment voucher validates supplier, unique document number, and positive amount.
- Payment records retain supplier ID, payment mode, reference, purpose, and timestamp.
- Overpayment is retained as supplier advance and reflected in the supplier ledger.

## Deployment
Replace the ERP project's existing files with this folder's files and deploy the full project.
The existing Firebase configuration and rules are preserved. Confirm Firebase hosting and Realtime Database permissions in your own project before live use.
\n\nPremium mobile refresh: dark graphite + gold/orange visual system, responsive cards, touch-friendly controls and compact mobile layouts. Store catalogue publishing remains restricted to the configured owner account.\n