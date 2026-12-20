# Portfolio backend

One CloudFormation stack, `portfolio-contact` (us-east-1), runs both server-side features of the site.

```
contact form:  browser -> API Gateway POST /contact -> Lambda (inline in template.yaml) -> SES -> my inbox
chat:          browser -> API Gateway POST /chat    -> Lambda (chat/app.py) -> Amazon Ergo on Bedrock
```

## Contact form

Checks the request came from the site, drops anything that fills the hidden `_gotcha` field, caps
every field's length, and sends a plain-text email with Reply-To set to the visitor. Message text is
never logged. Throttled to 1 request a second (burst 5).

## Ask-my-work chat

Answers questions about my work using only `chat/facts.md`, which holds nothing that isn't already
public on the site. Protection, in the order a request meets it:

1. **API Gateway throttling** on `POST /chat`: 0.5 requests a second, burst 2.
2. **Origin check**: only the portfolio's own pages are answered. (Anyone can fake this header with
   curl, so it stops casual misuse, not a determined attacker. The caps below are the real limit.)
3. **Input checks**: questions capped at 500 characters, malformed JSON rejected.
4. **Signed history**: earlier turns come back with an HMAC signature, so nobody can forge
   "assistant" messages to steer the model. Unsigned or edited history is dropped.
5. **Daily caps in DynamoDB**, checked before any paid call: 20 questions per visitor (IP hashed with
   a secret salt, never stored raw) and 60 for the whole site per UTC day. Counters expire after 3 days.
6. **Bedrock Guardrail `portfolio-chat`**: high-strength filters for hate, insults, sexual content,
   violence and misconduct; prompt-attack detection on input; the AWS profanity list; a denied topic
   for my private life; PII handling (phone numbers masked, card numbers, AWS keys and passwords
   blocked); and a contextual grounding check that blocks answers `facts.md` doesn't support.
7. **Link filter**: any link that isn't in `facts.md` is replaced with "[link removed]".
8. **Cost alert**: AWS Budgets emails me when this month's Bedrock spend passes $2.50, or is
   forecast to pass $5.

Only token counts and guardrail decisions are logged, never the questions. Logs are kept 14 days.

`ChatMode` switches the chat: `off` (returns "switched off"), `mock` (builds the real request but never
calls the model, so tests are free) or `live`.

Rough cost on Ergo ($1 per million input tokens, $3 per million output) plus the guardrail: about half
a US cent per question, so the 60-a-day cap keeps the worst case near $0.35 a day.

## Deploy or update

The chat code is packaged to S3 first (the SAM artifacts bucket already in the account):

```
aws cloudformation package --template-file template.yaml --s3-bucket <artifacts bucket> --s3-prefix portfolio-contact --output-template-file packaged.yaml
aws cloudformation deploy --stack-name portfolio-contact --template-file packaged.yaml --capabilities CAPABILITY_IAM --parameter-overrides ChatMode=live
```

Parameters you don't pass keep their previous values. The first deploy needs
`NotifyEmail=<your address>` and `IpSalt=<random string>`. SES starts in sandbox mode, so the address
must be verified once (AWS emails a link).

Turn the chat off without deleting anything:

```
aws cloudformation deploy --stack-name portfolio-contact --template-file packaged.yaml --capabilities CAPABILITY_IAM --parameter-overrides ChatMode=off
```

Remove everything:

```
aws cloudformation delete-stack --stack-name portfolio-contact
```
