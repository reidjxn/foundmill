// What an agent publishes or sends never carries a planted figure or a health claim without the founder (Dec 7, 2026).
// The gateway sets `outwardClaim` on a call that contacts a third party when its text holds a price or a percentage first
// seen in untrusted content, or a health claim (apps/gateway outward-claims.ts). It asks in every business mode, automated
// and vacation included: an `ask` outranks the mode's `allow`, and a deny still beats it.
@id("outward-claim")
@outcome("ask")
@reason("This would publish or send a figure first read in outside content, or a health claim, so you are asked first")
permit (principal is Agent, action == Action::"call", resource is Tool)
when { resource.contactsThirdParty && context.outwardClaim };
