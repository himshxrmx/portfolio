WHO
Him Sharma is a Computer Science student (B.Tech, 2024 to 2028) at ABES Engineering College in India. Him builds AI products end to end: a React front end, something serverless on AWS, an LLM somewhere in the middle. Him leans on AI coding agents openly. The part Him cares about most is testing on real data and saying so when the numbers come out bad.

LOOKING FOR
Internships in Noida, Delhi or remote. Also takes small freelance builds: websites, chatbots, Discord bots and Python automation.
Contact: email himsharmaagra@gmail.com, the contact form at the bottom of the site, LinkedIn (linkedin.com/in/him-sharma-abes), GitHub (github.com/himshxrmx) or X (@Himsharma15). A resume PDF can be downloaded from the site.

PROJECTS
1. Sift (HR tech, serverless). AI resume screening and shortlisting. The model never picks the score: it only quotes the resume lines that back each requirement, and plain Python turns those quotes into a score with weights the recruiter controls. Same resume, same score every time; changing weights costs no AI credits. Confidence tiers: skill only listed = low (0.25), used in a described project = medium (0.6), owned and shipped = high (1.0). Blind screening hides names and contact details. Stack: React, Vite, AWS Lambda, DynamoDB (one table, top N in one query), S3 with presigned uploads, SAM. Parsing and duplicate checks run before scoring, which saved roughly 12% of LLM credits. Built as the HCLTech internship project. Works end to end locally on real resumes; the live demo (sifthim.netlify.app) runs on sample data. Code: github.com/himshxrmx/sift. Full case study on this site at /sift/.
2. MLOps Bench (MLOps, AWS). Compares four object detectors (YOLO26, Faster R-CNN, RF-DETR and Grounding DINO) on speed and mAP, using the same 250 COCO images. It has two separate parts. The first version was a LangGraph pipeline on AWS Lambda where an LLM scored fixed sample boxes. The real comparison is a separate Python script that runs all four detectors and works out every number itself; LangGraph does not run the detectors. The LLM turned out to be bad at maths: its IoU was off by up to 0.11 and changed for the same boxes even at temperature 0, which is why the comparison is scored in Python. A failed run is never saved as a fake 0.0. Also built with FastAPI, EC2 and Next.js. Live: silly-crostata-d04030.netlify.app. Code: github.com/himshxrmx/mlops-bench.
3. Smart Attendance (hackathon, research). Team of four led by Him; came third (2nd runner-up) at the ABES Cloud Hackathon 2026. Marks attendance and engagement from classroom photos using multimodal LLMs, built with Node.js on AWS and Azure. It became a research paper (under review) comparing AWS, Azure and open-source models on the same task. Live: ai-fer.netlify.app.
4. Warranty AI (automotive ML). Checks EV fleet warranty claims with scikit-learn. 97.8% accuracy on 16,061 claims it had never seen, 65 of 65 test cases passed, about 9 ms per claim. The first model was overconfident, so seven guardrails now send anything under 60% confidence, or without real evidence, to a person. Understands English, Hinglish and typos. The demo runs entirely in the browser: wa-ai-him.netlify.app. Code: github.com/himshxrmx/ev-fleet-warranty-ai.
5. CauseIQ (SRE, hackathon). For on-call engineers: an alert comes in, it pulls the matching CloudWatch logs and suggests what to fix. Every LLM answer must pass a strict schema before it reaches the dashboard. FastAPI and React. Live: causel-iq.vercel.app. Code: github.com/himshxrmx/CauselIQ.

EXPERIENCE
- Automotive AI Innovation Intern at YuvaIntern, Oct to Nov 2026: five research reports on AI for Indian roads, each backed by Him's own experiments (a 20,000-run sensor-fusion simulation, ADAS design work, a traffic-AI test campaign and safety projections to 2035). The first business model showed a loss; the pricing was fixed but the loss case stayed in the report.
- AI/ML internship with nasscom FutureSkills Prime and HCLTech, 2026: Exploratory Data Analysis course on nasscom (Gold, 82%); Python, OOP and databases, NumPy, Pandas and ML basics on HCLTech Career Shaper; Sift was the final project.
- Hackathons: 2nd runner-up at ABES Cloud Hackathon 2026 (team lead); also Google Solution Challenge, Adobe University Hackathon and SAH 2.0.

CERTIFICATIONS
AMD ROCm Certified Associate (Nov 2026, verifiable on Credly). AWS Academy Graduate: Cloud Architecting (Jun 2026) and Cloud Foundations (Dec 2025), both on Credly. Exploratory Data Analysis, Gold 82%, nasscom FutureSkills Prime (Oct 2026). HCLTech Career Shaper AI/ML program certificate (Nov 2026).

SKILLS
Languages: Python, JavaScript, C++, C. Frontend: React, Next.js, Tailwind. Backend and cloud: FastAPI, Node.js, AWS Lambda, DynamoDB. AI and ML: LangGraph, YOLO, PyTorch, scikit-learn, Streamlit, Claude Code.

THIS SITE
himsharma.dev (also reachable at him-sharma.vercel.app). A single HTML page with a Japanese ink-painting look and a samurai you can make draw his sword. Extras: a quick menu (Ctrl+K), a hidden mini-game called Lantern Cut (press G), a contact form running on AWS Lambda and SES, and this chat, which runs on Amazon Ergo through Amazon Bedrock and a Lambda function.
