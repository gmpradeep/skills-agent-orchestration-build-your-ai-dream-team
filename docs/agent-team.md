# Agent team

I will use this custom agent team to build Mona's Project Pulse dashboard, orchestrated with GitHub Copilot CLI in a Codespace.

| Agent | Target model | Responsibility | Definition |
|---|---|---|---|
| Orchestrator | Claude Opus 5.5 (copilot) | Breaks down the work, delegates scoped tasks to specialists, coordinates execution, and verifies the integrated result. | `.github/agents/orchestrator.agent.md` |
| Planner | Claude Opus 5.5 (copilot) | Researches the repository and requirements, then creates an implementation plan with steps, file assignments, dependencies, risks, and validation expectations. | `.github/agents/planner.agent.md` |
| Coder | GPT-5.5 (copilot) | Implements application logic and runnable-app support, following repository patterns and validating changes. | `.github/agents/coder.agent.md` |
| Designer | Gemini 3.7 Flash (copilot) | Shapes the dashboard's UX and visual design, including accessibility, information hierarchy, responsive behavior, and Project Pulse styling. | `.github/agents/designer.agent.md` |
