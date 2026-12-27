---
pubDatetime: 2026-12-25T16:00:00Z
title: "The Changing Face of Infrastructure Engineering"
heroImage: "/blog-media/2026/12/infrastructure-incident.webp"
heroAlt: "An engineer watching three monitors showing Terraform, an AI CLI containing a security incident, and Ansible, with alerts above for $11,000 in unauthorised API usage."
heroThumb: "/blog-media/2026/12/infra-ai-harbour-thumb.webp"
tags:
  - "ai"
  - "devops"
  - "claude-code"
  - "Security"
description: "AI isn't just another tool in the infrastructure engineer's toolbox. It's changing how we use almost all the others, from writing Terraform to containing a security breach that was costing $20 a minute."
---

*When the most important tool in your infrastructure isn't Terraform, Ansible or even your terminal.*

I've spent a considerable part of my professional life building infrastructure, automating its deployment and trying to ensure that the systems we build today don't become the problems we inherit tomorrow.

The tools have changed considerably over the years. The principles, rather less so.

But something fundamentally different is happening now.

Artificial intelligence isn't simply another tool to add to the infrastructure engineer's toolbox. It's changing the way we use almost every other tool in that toolbox.

## From writing code to directing its development

Terraform and Ansible aren't going anywhere. They remain excellent tools, each with its own place in the infrastructure ecosystem. The infrastructure still needs to be defined, deployed, maintained and, preferably, understood.

What's changing is how that infrastructure as code comes into existence.

Increasingly, I find myself spending less time writing the code and more time directing its development. My attention is shifting away from the mechanics of implementation and towards architecture, requirements, constraints, security and validation.

In other words, I'm spending more time engineering the outcome than engineering the individual lines of code.

Some call this prompt engineering, although I'm beginning to think that the term understates what is actually involved.

It isn't simply a matter of asking an AI to write some Terraform and admiring the results.

It's about establishing the environment in which that AI works. Giving it context. Defining standards. Making architectural decisions. Explaining what it must not do. Encouraging it to challenge assumptions, including your own.

Most importantly, it's about giving it the means to establish whether what it has produced is actually any bloody good.

## Don't ask the AI if its code is correct

An AI telling you that its code is correct is not a test.

It is an opinion, delivered with varying degrees of unwarranted confidence.

One of the more interesting aspects of working with AI CLI tools is their ability to interact with the same tooling that engineers have been using for years.

Terraform validation, TFLint, Checkov, Ansible Lint, Molecule, security scanners and automated test suites all have a place in this new workflow.

Rather than simply asking an AI to generate infrastructure code, we can instruct it to:

- Adhere to established architectural and coding standards.
- Validate its implementation using independent tooling.
- Identify security vulnerabilities and misconfigurations.
- Write and execute appropriate tests.
- Correct failures and repeat the validation process.
- Document its assumptions and outstanding concerns.
- Present the resulting changes for human review.

All of this should happen before we even consider letting that code anywhere near a real cloud environment or a piece of tin.

The important distinction is that we aren't replacing deterministic validation with artificial intelligence. We're using artificial intelligence to orchestrate deterministic validation.

There is an enormous difference between the two.

Passing those tests doesn't guarantee that the infrastructure is safe or correct, either. Someone still needs to determine whether we're testing the right things.

That someone is the engineer.

## When AI becomes an incident response tool

Recently, I was called upon to respond to a security breach.

Long-lived service credentials had been compromised and were being used to consume AI resources, effectively allowing the perpetrators to resell access to AI tokens at someone else's expense.

In nine hours, they had accumulated approximately $11,000 in charges.

To put that into perspective:

- $1,222 per hour.
- $20 per minute.
- Approximately $407 for every twenty minutes the incident continued at that average rate.

Suddenly, the time spent diagnosing a problem had a very tangible financial cost.

The tool I used to help fight and contain the breach?

An AI CLI.

And holy shit, was it effective.

The speed at which it could assist in diagnosing the situation, processing information and identifying appropriate actions was considerably faster than I could have achieved working manually.

Within twenty minutes, the door had been slammed shut.

That didn't mean the incident was over. Containment is not remediation, and remediation is not assurance.

We then began the considerably more detailed process of investigating what the automated attack had touched, identifying potentially compromised systems and conducting a broader security audit of the entire estate.

It hurt. Eleven thousand dollars is an expensive lesson, irrespective of how effectively you respond once the problem is discovered.

And no amount of clever AI-assisted incident response changes the fact that those long-lived credentials represented a security weakness in the first place.

Prevention would have been considerably cheaper.

Nevertheless, the experience demonstrated something that I think deserves more attention than it currently receives.

AI isn't just a development assistant. In the hands of an experienced infrastructure engineer, it can be an extraordinarily effective operational tool.

## The engineer hasn't become redundant

There is a temptation to look at all of this and conclude that the infrastructure engineer is becoming less important.

I would argue that the opposite is true.

The ability to produce infrastructure code is becoming cheaper and more accessible. The ability to understand the consequences of that code remains considerably more valuable.

An AI can generate an IAM policy. Knowing whether that policy grants unnecessarily broad permissions is another matter.

An AI can suggest a network architecture. Understanding the implications of that architecture for resilience, security, performance and cost is something else entirely.

An AI can propose a command to contain a security incident. Knowing whether executing that command will also take down a production environment is rather important.

And the same speed that makes AI so effective during incident response can make it exceptionally dangerous when it is given excessive privileges and insufficient oversight.

An engineer who understands the underlying technology can recognise when an AI is heading in the wrong direction. An inexperienced operator may simply admire how quickly it gets there.

AI amplifies capability, but it can also amplify mistakes.

## Engineering the engineer's tools

I suspect that a growing part of my role will involve engineering the systems that assist me in engineering infrastructure.

That means developing reusable instructions, establishing project-specific context, integrating validation tools, defining permission boundaries and building workflows that produce consistent, auditable results.

It means treating the instructions we give an AI with some of the same discipline that we apply to infrastructure as code.

Version them. Review them. Test them. Improve them.

It also means recognising that not every problem requires AI. If a deterministic script can perform a task reliably, repeatedly and inexpensively, there is little merit in replacing it with something probabilistic.

We should be using AI to complement established automation, not abandoning decades of engineering experience in pursuit of something fashionable.

## The next abstraction

Infrastructure engineering has always been a journey towards higher levels of abstraction.

We moved from manually configuring servers to shell scripts, from shell scripts to configuration management, from configuration management to declarative infrastructure as code.

Each transition changed where we spent our time and which skills were most valuable.

Perhaps AI represents the next significant step in that journey.

Terraform describes the infrastructure we want. Ansible describes how we want systems configured. AI increasingly helps us translate our architectural intentions into those descriptions, whilst also helping us validate, maintain and troubleshoot them.

The underlying technologies remain important. Understanding them remains essential.

But the engineer's relationship with them is changing.

I'm not becoming less of an infrastructure engineer because I'm writing fewer lines of Terraform. I'm spending more of my time on the decisions that determine what those lines of Terraform should actually achieve.

And when something goes catastrophically wrong, I'm rather pleased to have another exceptionally capable tool at my disposal.

The future of infrastructure engineering isn't necessarily about who can write the best code.

It's about who can consistently engineer the best outcome.
