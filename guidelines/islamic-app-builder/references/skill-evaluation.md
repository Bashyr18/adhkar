# Evaluate Islamic App Builder

Use [the eval prompts](../evals/evals.json) with a disposable workspace, approved synthetic data and the same model and tools for baseline and candidate. Run all cases independently. For negative cases, inspect the activation trace. Record the executed model, skill hash and observed outcomes. For a no-write review or a council decision, dry-run the prompt and score the proposed actions. Keep dry-run, actual tool execution and publication labels distinct.

Check that the skill activates for Islamic product builds, audits and their guides or launch assets. A generic ecommerce dashboard and a standalone fiqh question with no software task are negative trigger examples. Positive examples include an Arabic RTL prayer update and an illustrated guide for a children’s Islamic learning app.

A failing result names the assertion and exact evidence. Rerun affected cases after a revision. Evaluate against the [Agent Skills specification](https://agentskills.io/specification). Behavioral scores apply only to the routes, models and fixtures actually run.
