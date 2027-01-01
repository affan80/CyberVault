
const roadmap = {
  1: {
    name: "Cybersecurity Foundations",
    subtitle: "Build the foundation before attempting advanced security assessments.",
    color: "green",
    days: [
      {
        title: "Environment and Project Audit",
        goal: "Know your systems, projects, tools, and authorized testing boundaries.",
        topics: ["Git and GitHub", "Lab architecture", "Project status", "Testing scope"],
        tasks: [
          "Create a cybersecurity workspace with folders for notes, reports, screenshots, and evidence.",
          "Review CyberKit.js, IOT_Scanner, and Autopentester repositories.",
          "Mark each project feature as implemented, tested, incomplete, or planned.",
          "Inventory Proxmox nodes, VMs, operating systems, network ranges, and available resources.",
          "Create a list of assets you own or are explicitly authorized to test.",
          "Create a daily learning log and record your starting skill level."
        ],
        learn: [
          ["Git documentation", "https://git-scm.com/doc"],
          ["GitHub Skills", "https://skills.github.com/"],
          ["Proxmox documentation", "https://pve.proxmox.com/pve-docs/"],
          ["OWASP Testing Guide", "https://owasp.org/www-project-web-security-testing-guide/"]
        ],
        practice: [
          ["Your GitHub repositories", "https://github.com/affan80"],
          ["GitHub Skills exercises", "https://skills.github.com/"],
          ["Proxmox lab", "https://pve.proxmox.com/"]
        ],
        dos: ["Keep a record of what is actually working.", "Take screenshots of important configurations.", "Use isolated lab VMs for experiments."],
        donts: ["Do not claim unfinished features as implemented.", "Do not scan networks without permission.", "Do not store passwords or API keys in notes or repositories."],
        output: "A lab inventory, project status report, and authorized asset list.",
        time: "3–4 hours"
      },
      {
        title: "Web Security Fundamentals",
        goal: "Understand how browsers, servers, and web applications communicate.",
        topics: ["HTTP and HTTPS", "Cookies and sessions", "Authentication and authorization", "XSS, SQLi, CSRF"],
        tasks: [
          "Study HTTP methods, status codes, headers, requests, and responses.",
          "Understand cookies, sessions, session expiration, and secure cookie flags.",
          "Compare authentication with authorization using examples.",
          "Learn the root causes of SQL injection, XSS, and CSRF.",
          "Complete beginner-level PortSwigger labs.",
          "Start OWASP Juice Shop locally and explore its normal functionality.",
          "Write notes describing each vulnerability, impact, and defense."
        ],
        learn: [
          ["MDN HTTP overview", "https://developer.mozilla.org/en-US/docs/Web/HTTP"],
          ["PortSwigger Web Security Academy", "https://portswigger.net/web-security"],
          ["OWASP Top 10", "https://owasp.org/www-project-top-ten/"],
          ["OWASP Cheat Sheet Series", "https://cheatsheetseries.owasp.org/"]
        ],
        practice: [
          ["PortSwigger beginner labs", "https://portswigger.net/web-security/all-labs"],
          ["OWASP Juice Shop", "https://owasp.org/www-project-juice-shop/"],
          ["Burp Suite Community", "https://portswigger.net/burp/communitydownload"]
        ],
        dos: ["Understand the root cause before trying to reproduce a vulnerability.", "Use Burp Repeater to understand individual requests.", "Write down both vulnerable and secure behavior."],
        donts: ["Do not test public websites without authorization.", "Do not confuse a tool alert with a confirmed vulnerability.", "Do not copy lab solutions without understanding them."],
        output: "Web security notes and at least three completed beginner lab exercises.",
        time: "3–4 hours"
      },
      {
        title: "API Security Fundamentals",
        goal: "Understand REST APIs and the security controls protecting them.",
        topics: ["REST and JSON", "JWT", "BOLA and BFLA", "Input validation"],
        tasks: [
          "Understand endpoints, HTTP methods, parameters, and JSON responses.",
          "Learn how API authentication differs from endpoint authorization.",
          "Study JWT structure and signature validation concepts.",
          "Understand BOLA and BFLA with simple examples.",
          "Learn mass assignment, excessive data exposure, and rate limiting.",
          "Create an endpoint inventory for a local practice API.",
          "Write down security checks for every endpoint."
        ],
        learn: [
          ["OWASP API Security Top 10", "https://owasp.org/www-project-api-security/"],
          ["JWT Introduction", "https://jwt.io/introduction"],
          ["Postman Learning Center", "https://learning.postman.com/"],
          ["OWASP API Security project", "https://owasp.org/www-project-api-security/"]
        ],
        practice: [
          ["OWASP crAPI", "https://github.com/OWASP/crAPI"],
          ["Postman API fundamentals", "https://learning.postman.com/docs/introduction/overview/"],
          ["PortSwigger API testing labs", "https://portswigger.net/web-security"]
        ],
        dos: ["Check authorization for every object and action.", "Keep a record of endpoints and expected permissions.", "Use test accounts and test data."],
        donts: ["Do not expose real user data in reports.", "Do not assume a valid JWT means a user is authorized.", "Do not test third-party APIs without permission."],
        output: "An API endpoint inventory and an API security checklist.",
        time: "3–4 hours"
      },
      {
        title: "Secure Code Review and Dependency Security",
        goal: "Find insecure code patterns and understand dependency risk.",
        topics: ["SAST", "SCA", "Secret scanning", "DAST"],
        tasks: [
          "Learn the difference between SAST, DAST, and SCA.",
          "Choose one of your own repositories for review.",
          "Run Semgrep and inspect its findings.",
          "Run OSV-Scanner and understand vulnerable dependency reports.",
          "Run Gitleaks to check for accidentally committed secrets.",
          "Run OWASP ZAP against a local test application.",
          "Manually validate findings and document false positives."
        ],
        learn: [
          ["Semgrep documentation", "https://semgrep.dev/docs/"],
          ["OSV-Scanner documentation", "https://google.github.io/osv-scanner/"],
          ["Gitleaks documentation", "https://github.com/gitleaks/gitleaks"],
          ["OWASP ZAP documentation", "https://www.zaproxy.org/docs/"]
        ],
        practice: [
          ["Semgrep Playground", "https://semgrep.dev/playground/"],
          ["OSV-Scanner GitHub", "https://github.com/google/osv-scanner"],
          ["Gitleaks GitHub", "https://github.com/gitleaks/gitleaks"],
          ["ZAP Getting Started", "https://www.zaproxy.org/getting-started/"]
        ],
        dos: ["Record tool version and scan configuration.", "Validate high-severity results manually.", "Prioritize exploitable and relevant findings."],
        donts: ["Do not publish secrets found during scans.", "Do not blindly suppress scanner findings.", "Do not scan applications outside your authorized scope."],
        output: "A security scan report with confirmed findings and remediation notes.",
        time: "3–5 hours"
      },
      {
        title: "Networking and Authorized Asset Discovery",
        goal: "Understand network communication and safely inventory your own lab.",
        topics: ["TCP and UDP", "DNS and DHCP", "IP addressing", "Nmap and Wireshark"],
        tasks: [
          "Review IPv4 addressing, subnet masks, gateways, and DNS.",
          "Understand TCP connections and UDP communication.",
          "Draw your Proxmox network topology.",
          "Identify your authorized lab IP addresses.",
          "Use Nmap only against your own lab devices.",
          "Capture benign DNS and TCP traffic in Wireshark.",
          "Document discovered services and why they are needed."
        ],
        learn: [
          ["Nmap reference guide", "https://nmap.org/book/man.html"],
          ["Wireshark user guide", "https://www.wireshark.org/docs/wsug_html_chunked/"],
          ["Cisco Skills for All", "https://skillsforall.com/"]
        ],
        practice: [
          ["Wireshark sample captures", "https://wiki.wireshark.org/SampleCaptures"],
          ["Nmap official documentation", "https://nmap.org/book/"],
          ["Cisco Packet Tracer resources", "https://skillsforall.com/"]
        ],
        dos: ["Confirm the target IP belongs to your lab.", "Keep a record of scan scope and time.", "Understand each discovered service."],
        donts: ["Do not scan random public IP ranges.", "Do not assume every open port is a vulnerability.", "Do not disrupt services on shared systems."],
        output: "A network diagram and authorized asset/service inventory.",
        time: "3–4 hours"
      },
      {
        title: "Linux Security Fundamentals",
        goal: "Administer Linux systems and understand basic hardening.",
        topics: ["Users and groups", "File permissions", "sudo and SSH", "System services and logs"],
        tasks: [
          "Inspect local users and groups.",
          "Understand read, write, and execute permissions.",
          "Practice permissions in a temporary test directory.",
          "Review sudo access and SSH configuration.",
          "Inspect running services and systemd units.",
          "Read authentication and system logs.",
          "Write a basic Linux hardening checklist."
        ],
        learn: [
          ["Linux Journey", "https://linuxjourney.com/"],
          ["Ubuntu Server Guide", "https://documentation.ubuntu.com/server/"],
          ["Linux man-pages", "https://man7.org/linux/man-pages/"]
        ],
        practice: [
          ["OverTheWire Bandit", "https://overthewire.org/wargames/bandit/"],
          ["Linux Journey exercises", "https://linuxjourney.com/"],
          ["Ubuntu lab VM", "https://ubuntu.com/download/server"]
        ],
        dos: ["Practice in a VM or disposable test account.", "Understand commands before running them with sudo.", "Keep SSH access recoverable."],
        donts: ["Do not change permissions recursively without understanding the impact.", "Do not disable security controls just to make a task work.", "Do not expose SSH management services unnecessarily."],
        output: "Linux command notes and a hardening checklist.",
        time: "3–4 hours"
      },
      {
        title: "Windows Security Fundamentals",
        goal: "Understand Windows endpoint security and administration.",
        topics: ["Local users and groups", "NTFS permissions", "Services", "Event Viewer and Defender"],
        tasks: [
          "Explore local users and groups in a Windows VM.",
          "Review NTFS permissions on test folders.",
          "Inspect Windows services and startup configuration.",
          "Explore Event Viewer security logs.",
          "Review Microsoft Defender status.",
          "Use PowerShell to inspect system information.",
          "Write down five endpoint hardening recommendations."
        ],
        learn: [
          ["Microsoft Windows Security", "https://learn.microsoft.com/en-us/windows/security/"],
          ["PowerShell documentation", "https://learn.microsoft.com/en-us/powershell/"],
          ["Windows auditing overview", "https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/basic-audit-policy-recommendations"]
        ],
        practice: [
          ["Microsoft Learn Windows modules", "https://learn.microsoft.com/en-us/training/browse/?products=windows"],
          ["PowerShell learning", "https://learn.microsoft.com/en-us/training/powershell/"]
        ],
        dos: ["Use a disposable VM for configuration experiments.", "Record baseline and changed settings.", "Understand the purpose of security events."],
        donts: ["Do not disable Defender on a normal machine.", "Do not modify domain policies without authorization.", "Do not delete logs to hide activity."],
        output: "Windows endpoint review and hardening checklist.",
        time: "3–4 hours"
      },
      {
        title: "Wazuh SIEM Fundamentals",
        goal: "Understand endpoint telemetry, alerts, and basic security investigations.",
        topics: ["Wazuh manager and agents", "Log ingestion", "File integrity monitoring", "Alert triage"],
        tasks: [
          "Check the health of your Wazuh manager.",
          "Review agent connectivity and status.",
          "Confirm that authorized endpoint logs are being received.",
          "Understand the structure of a Wazuh alert.",
          "Use a test file to understand file integrity monitoring.",
          "Generate benign events in a lab endpoint.",
          "Investigate one alert and record its meaning."
        ],
        learn: [
          ["Wazuh documentation", "https://documentation.wazuh.com/current/"],
          ["Wazuh quickstart", "https://documentation.wazuh.com/current/quickstart.html"],
          ["MITRE ATT&CK", "https://attack.mitre.org/"]
        ],
        practice: [
          ["Wazuh lab guide", "https://documentation.wazuh.com/current/learning-wazuh/index.html"],
          ["Wazuh ruleset", "https://documentation.wazuh.com/current/user-manual/ruleset/index.html"]
        ],
        dos: ["Check timestamps and source endpoint.", "Investigate alert context before deciding severity.", "Record false positives and tuning ideas."],
        donts: ["Do not assume every alert is an incident.", "Do not suppress alerts without understanding them.", "Do not generate disruptive activity outside your lab."],
        output: "A Wazuh alert investigation with evidence and an explanation.",
        time: "3–4 hours"
      },
      {
        title: "Project Integration and Consolidation",
        goal: "Apply your new knowledge to an existing security project.",
        topics: ["Authentication and authorization", "Scope enforcement", "Evidence handling", "Testing"],
        tasks: [
          "Select CyberKit.js, IOT_Scanner, or Autopentester.",
          "Read the relevant source code and existing tests.",
          "Identify one specific security improvement.",
          "Write a small implementation plan and acceptance criteria.",
          "Implement or test the improvement.",
          "Run relevant tests and record their output.",
          "Update documentation to reflect actual behavior."
        ],
        learn: [
          ["OWASP ASVS", "https://owasp.org/www-project-application-security-verification-standard/"],
          ["OWASP Cheat Sheets", "https://cheatsheetseries.owasp.org/"],
          ["NIST SSDF", "https://csrc.nist.gov/Projects/ssdf"]
        ],
        practice: [
          ["CyberKit.js", "https://github.com/affan80/CyberKit.js"],
          ["IOT_Scanner", "https://github.com/affan80/IOT_Scanner"],
          ["Autopentester", "https://github.com/affan80/Autopentester"]
        ],
        dos: ["Use tests to prove that a change works.", "Keep changes small and reviewable.", "Clearly label planned versus implemented functionality."],
        donts: ["Do not rewrite an entire project unnecessarily.", "Do not merge untested security-sensitive changes.", "Do not claim a security fix without regression testing."],
        output: "One tested project improvement and updated technical documentation.",
        time: "3–5 hours"
      },
      {
        title: "Career Baseline and Initial Applications",
        goal: "Prepare honest career materials and identify suitable internship opportunities.",
        topics: ["AppSec roles", "VAPT roles", "Resume writing", "Portfolio evidence"],
        tasks: [
          "List skills you can demonstrate with evidence.",
          "Draft an AppSec internship resume.",
          "Draft a VAPT or Red Team internship resume.",
          "Update your GitHub profile and pinned repositories.",
          "Review your TryHackMe profile and learning history.",
          "Find 15 relevant internship openings.",
          "Shortlist five opportunities based on eligibility and skills."
        ],
        learn: [
          ["Harvard resume guide", "https://careerservices.fas.harvard.edu/resources/create-a-resume/"],
          ["GitHub profile guidance", "https://docs.github.com/en/account-and-profile"],
          ["LinkedIn career resources", "https://www.linkedin.com/business/talent/blog"]
        ],
        practice: [
          ["LinkedIn Jobs", "https://www.linkedin.com/jobs/"],
          ["Internshala", "https://internshala.com/"],
          ["Wellfound", "https://wellfound.com/jobs"],
          ["TryHackMe profile", "https://tryhackme.com/p/Mohammadaffan"]
        ],
        dos: ["Use real projects and measurable evidence.", "Tailor your resume to the role.", "Keep a record of application dates."],
        donts: ["Do not invent internships or professional experience.", "Do not list tools you cannot explain.", "Do not send the same generic resume to every role."],
        output: "Two resume drafts, updated profiles, and a shortlist of five roles.",
        time: "3–4 hours"
      }
    ]
  },

  2: {
    name: "Practical Security Engineering",
    subtitle: "Move from understanding vulnerabilities to validating, documenting, and fixing them.",
    color: "blue",
    days: [
      {
        title: "Advanced Web Application Security",
        goal: "Perform structured testing in authorized web security labs.",
        topics: ["Access control", "IDOR", "SQL injection", "XSS and CSRF", "Session security"],
        tasks: [
          "Review the OWASP Top 10 and identify relevant application controls.",
          "Complete access-control and authentication labs in PortSwigger.",
          "Study SQL injection and XSS root causes in training environments.",
          "Understand CSRF tokens, SameSite cookies, and origin validation.",
          "Review session expiration and secure cookie configuration.",
          "Document two findings with evidence, impact, and remediation."
        ],
        learn: [
          ["PortSwigger access control", "https://portswigger.net/web-security/access-control"],
          ["PortSwigger authentication", "https://portswigger.net/web-security/authentication"],
          ["OWASP ASVS", "https://owasp.org/www-project-application-security-verification-standard/"],
          ["OWASP Cheat Sheets", "https://cheatsheetseries.owasp.org/"]
        ],
        practice: [
          ["PortSwigger all labs", "https://portswigger.net/web-security/all-labs"],
          ["OWASP Juice Shop", "https://owasp.org/www-project-juice-shop/"],
          ["Burp Suite Community", "https://portswigger.net/burp/communitydownload"]
        ],
        dos: ["Use separate test accounts for authorization checks.", "Capture before-and-after evidence.", "Explain the security impact in business terms."],
        donts: ["Do not access real users' accounts or data.", "Do not test production applications without written authorization.", "Do not report an issue without validating it."],
        output: "A web assessment report with at least two validated lab findings.",
        time: "4 hours"
      },
      {
        title: "API Security Assessment",
        goal: "Assess API authorization, authentication, and data protection.",
        topics: ["BOLA and BFLA", "JWT", "Mass assignment", "Rate limiting", "Data exposure"],
        tasks: [
          "Select an authorized API training environment.",
          "Inventory endpoints, methods, parameters, and authentication requirements.",
          "Review object-level and function-level authorization.",
          "Study JWT signature, issuer, audience, and expiration validation.",
          "Review mass assignment and excessive data exposure risks.",
          "Review rate limiting and input validation behavior.",
          "Write a prioritized API security report."
        ],
        learn: [
          ["OWASP API Security Top 10", "https://owasp.org/www-project-api-security/"],
          ["JWT best practices", "https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html"],
          ["OWASP Authorization Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"]
        ],
        practice: [
          ["OWASP crAPI", "https://github.com/OWASP/crAPI"],
          ["Postman learning", "https://learning.postman.com/"],
          ["PortSwigger API testing", "https://portswigger.net/web-security"]
        ],
        dos: ["Use test identities with different roles.", "Verify server-side authorization.", "Sanitize sensitive values in evidence."],
        donts: ["Do not enumerate real customer identifiers.", "Do not overload APIs with requests.", "Do not treat token decoding as proof of token validity."],
        output: "An endpoint inventory and a complete API security report.",
        time: "4 hours"
      },
      {
        title: "Security Testing Pipeline",
        goal: "Integrate repeatable security checks into your own development workflow.",
        topics: ["SAST", "DAST", "SCA", "Secret scanning", "CI/CD"],
        tasks: [
          "Choose one owned repository.",
          "Add Semgrep scanning to a local or CI workflow.",
          "Run OSV-Scanner and review dependency findings.",
          "Add Gitleaks secret scanning.",
          "Run ZAP against a local test application.",
          "Review the output and classify confirmed findings and false positives.",
          "Document how developers should respond to failures."
        ],
        learn: [
          ["Semgrep documentation", "https://semgrep.dev/docs/"],
          ["GitHub Actions", "https://docs.github.com/en/actions"],
          ["OSV-Scanner", "https://google.github.io/osv-scanner/"],
          ["OWASP ZAP", "https://www.zaproxy.org/docs/"]
        ],
        practice: [
          ["Semgrep Playground", "https://semgrep.dev/playground/"],
          ["Gitleaks", "https://github.com/gitleaks/gitleaks"],
          ["OSV-Scanner", "https://github.com/google/osv-scanner"],
          ["ZAP Getting Started", "https://www.zaproxy.org/getting-started/"]
        ],
        dos: ["Pin and document tool versions where practical.", "Make scan results reproducible.", "Review findings before failing a build."],
        donts: ["Do not commit tokens to CI configuration.", "Do not run DAST against production without approval.", "Do not hide failures just to get a green pipeline."],
        output: "A security pipeline with documented scan results and remediation steps.",
        time: "4–5 hours"
      },
      {
        title: "Vulnerability Research and Reporting",
        goal: "Turn technical observations into clear, useful security findings.",
        topics: ["Root cause", "CVSS", "Impact", "Evidence", "Remediation"],
        tasks: [
          "Study CVSS severity and understand its limitations.",
          "Choose two findings from authorized labs or your own code.",
          "Reproduce each finding safely.",
          "Identify the affected component and root cause.",
          "Write impact and realistic attack preconditions.",
          "Recommend a specific fix and a regression test.",
          "Retest and record the result."
        ],
        learn: [
          ["FIRST CVSS", "https://www.first.org/cvss/"],
          ["NIST SP 800-115", "https://csrc.nist.gov/pubs/sp/800/115/final"],
          ["OWASP Testing Guide", "https://owasp.org/www-project-web-security-testing-guide/"]
        ],
        practice: [
          ["PortSwigger labs", "https://portswigger.net/web-security/all-labs"],
          ["OWASP Juice Shop", "https://owasp.org/www-project-juice-shop/"],
          ["OWASP crAPI", "https://github.com/OWASP/crAPI"]
        ],
        dos: ["Separate observed facts from assumptions.", "Explain impact and prerequisites.", "Include a retest result."],
        donts: ["Do not inflate severity to make a report look impressive.", "Do not include secrets or personal data in screenshots.", "Do not claim exploitability beyond your evidence."],
        output: "Two complete vulnerability reports.",
        time: "4 hours"
      },
      {
        title: "Network Security Assessment",
        goal: "Review your own network's exposure and configuration.",
        topics: ["Segmentation", "Service inventory", "Firewall rules", "Traffic analysis"],
        tasks: [
          "Document your lab's authorized network ranges.",
          "Review Proxmox network bridges and VM connectivity.",
          "Inventory services on your own lab systems.",
          "Use Wireshark to inspect benign network traffic.",
          "Review firewall rules and management access.",
          "Identify unnecessary exposed services.",
          "Write recommendations for network hardening."
        ],
        learn: [
          ["Nmap reference", "https://nmap.org/book/man.html"],
          ["Wireshark guide", "https://www.wireshark.org/docs/wsug_html_chunked/"],
          ["Ubuntu firewall documentation", "https://documentation.ubuntu.com/server/how-to/security/firewalls/"]
        ],
        practice: [
          ["Wireshark sample captures", "https://wiki.wireshark.org/SampleCaptures"],
          ["Cisco Packet Tracer", "https://skillsforall.com/"],
          ["Your Proxmox lab", "https://pve.proxmox.com/"]
        ],
        dos: ["Confirm scope before discovery.", "Record network diagrams and firewall decisions.", "Review business or lab purpose of each service."],
        donts: ["Do not scan networks you do not administer.", "Do not change firewall rules without a rollback plan.", "Do not interrupt shared services."],
        output: "A network assessment report and updated network diagram.",
        time: "4 hours"
      },
      {
        title: "Windows Endpoint Security",
        goal: "Review Windows endpoint controls and event visibility.",
        topics: ["Accounts and groups", "NTFS", "Services", "Event logs", "Defender"],
        tasks: [
          "Review local accounts and privileged groups.",
          "Inspect NTFS permissions on selected test folders.",
          "Review service configuration and startup behavior.",
          "Inspect Windows security logs.",
          "Review Defender status and protection settings.",
          "Identify useful endpoint events for monitoring.",
          "Write an endpoint hardening checklist."
        ],
        learn: [
          ["Microsoft Windows Security", "https://learn.microsoft.com/en-us/windows/security/"],
          ["Windows auditing", "https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/basic-audit-policy-recommendations"],
          ["PowerShell", "https://learn.microsoft.com/en-us/powershell/"]
        ],
        practice: [
          ["Microsoft Learn Windows", "https://learn.microsoft.com/en-us/training/browse/?products=windows"],
          ["PowerShell training", "https://learn.microsoft.com/en-us/training/powershell/"]
        ],
        dos: ["Use a lab VM.", "Preserve relevant logs.", "Document the expected behavior of security controls."],
        donts: ["Do not disable endpoint protection for convenience.", "Do not delete audit logs.", "Do not change shared system policies without approval."],
        output: "A Windows endpoint review and hardening checklist.",
        time: "3–4 hours"
      },
      {
        title: "Active Directory Fundamentals",
        goal: "Understand enterprise identity, authentication, and access management.",
        topics: ["AD DS", "Domains and forests", "Kerberos and LDAP", "Group Policy"],
        tasks: [
          "Study the purpose of Active Directory Domain Services.",
          "Understand domains, forests, OUs, and domain controllers.",
          "Learn the roles of Kerberos and LDAP.",
          "Understand Group Policy and centralized configuration.",
          "Review privileged groups and least privilege.",
          "Learn why service-account hygiene matters.",
          "Draw a conceptual AD lab architecture."
        ],
        learn: [
          ["Microsoft AD DS", "https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/active-directory-domain-services"],
          ["Kerberos authentication overview", "https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview"],
          ["Group Policy overview", "https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-overview"]
        ],
        practice: [
          ["Microsoft Learn AD DS modules", "https://learn.microsoft.com/en-us/training/browse/?products=windows-server"],
          ["Windows Server evaluation", "https://www.microsoft.com/en-us/evalcenter/evaluate-windows-server"]
        ],
        dos: ["Understand identity flows before attempting assessments.", "Use a dedicated isolated lab if building AD.", "Document role and permission boundaries."],
        donts: ["Do not experiment on a college or employer domain.", "Do not make broad domain policy changes.", "Do not collect real credentials."],
        output: "An AD architecture diagram and a glossary of core concepts.",
        time: "4 hours"
      },
      {
        title: "Controlled Red Team Simulation",
        goal: "Practice planning, scope discipline, and evidence collection in a permitted lab.",
        topics: ["Rules of engagement", "Scope", "Stop conditions", "MITRE ATT&CK"],
        tasks: [
          "Select a training room that explicitly permits the exercise.",
          "Read the platform's rules and define the allowed targets.",
          "Write objectives, exclusions, and stop conditions.",
          "Map learning objectives to relevant MITRE ATT&CK techniques.",
          "Perform only the activities permitted by the lab.",
          "Record observations and sanitized evidence.",
          "Clean up temporary resources and write lessons learned."
        ],
        learn: [
          ["MITRE ATT&CK", "https://attack.mitre.org/"],
          ["NIST SP 800-115", "https://csrc.nist.gov/pubs/sp/800/115/final"],
          ["PTES overview", "http://www.pentest-standard.org/"]
        ],
        practice: [
          ["TryHackMe", "https://tryhackme.com/"],
          ["Hack The Box Academy", "https://academy.hackthebox.com/"],
          ["OWASP Juice Shop", "https://owasp.org/www-project-juice-shop/"]
        ],
        dos: ["Keep written scope and stop conditions.", "Use platform-provided lab targets.", "Record what you did and what you learned."],
        donts: ["Do not pivot outside the lab.", "Do not reuse techniques on real systems without permission.", "Do not access or retain data outside the exercise."],
        output: "A controlled lab report with scope, methodology, evidence, and cleanup notes.",
        time: "4–5 hours"
      },
      {
        title: "Wazuh Monitoring and Detection",
        goal: "Investigate alerts and understand how detection rules work.",
        topics: ["Agent health", "Log ingestion", "Alert triage", "MITRE mapping"],
        tasks: [
          "Verify Wazuh manager and agent health.",
          "Confirm that expected logs arrive from an authorized endpoint.",
          "Generate benign security-relevant events.",
          "Inspect alert details and source information.",
          "Review the rule that generated a selected alert.",
          "Map a relevant alert to MITRE ATT&CK.",
          "Propose one detection improvement."
        ],
        learn: [
          ["Wazuh documentation", "https://documentation.wazuh.com/current/"],
          ["Wazuh ruleset", "https://documentation.wazuh.com/current/user-manual/ruleset/index.html"],
          ["MITRE ATT&CK", "https://attack.mitre.org/"]
        ],
        practice: [
          ["Wazuh learning guide", "https://documentation.wazuh.com/current/learning-wazuh/index.html"],
          ["Wazuh rules and decoders", "https://documentation.wazuh.com/current/user-manual/ruleset/index.html"]
        ],
        dos: ["Correlate alerts with endpoint and time context.", "Record false positives.", "Use benign events for controlled validation."],
        donts: ["Do not assume one alert proves compromise.", "Do not disable rules without review.", "Do not generate disruptive activity on shared systems."],
        output: "An alert investigation report and a detection improvement proposal.",
        time: "3–4 hours"
      },
      {
        title: "Project Integration and Security Review",
        goal: "Demonstrate a real engineering improvement in one of your projects.",
        topics: ["Secure architecture", "Scope validation", "Evidence integrity", "Regression testing"],
        tasks: [
          "Select one project: CyberKit.js, IOT_Scanner, or Autopentester.",
          "Review the actual code and current test coverage.",
          "Identify one concrete security or reliability improvement.",
          "Define acceptance criteria before implementation.",
          "Implement or test the change.",
          "Run relevant tests and save the output.",
          "Update documentation and list remaining limitations."
        ],
        learn: [
          ["NIST SSDF", "https://csrc.nist.gov/Projects/ssdf"],
          ["OWASP ASVS", "https://owasp.org/www-project-application-security-verification-standard/"],
          ["GitHub Actions", "https://docs.github.com/en/actions"]
        ],
        practice: [
          ["CyberKit.js", "https://github.com/affan80/CyberKit.js"],
          ["IOT_Scanner", "https://github.com/affan80/IOT_Scanner"],
          ["Autopentester", "https://github.com/affan80/Autopentester"]
        ],
        dos: ["Make one measurable improvement.", "Keep tests reproducible.", "Distinguish completed work from planned work."],
        donts: ["Do not claim a feature works without testing it.", "Do not bypass scope or authorization checks.", "Do not merge security-sensitive changes without review."],
        output: "One tested project improvement with a concise technical write-up.",
        time: "4–5 hours"
      }
    ]
  },

  3: {
    name: "Career Launch",
    subtitle: "Turn your practical skills into professional evidence, a portfolio, and internship applications.",
    color: "purple",
    days: [
      {
        title: "Application Security Capstone",
        goal: "Complete an end-to-end web application security assessment in an authorized environment.",
        topics: ["Scope", "Application mapping", "Access control", "Input validation", "Session security"],
        tasks: [
          "Choose an intentionally vulnerable lab or an application you own.",
          "Define scope, exclusions, and assessment objectives.",
          "Map application pages, roles, and key functions.",
          "Review authentication, authorization, and session behavior.",
          "Test input handling using permitted lab exercises.",
          "Validate findings and capture sanitized evidence.",
          "Write a report with prioritized remediation."
        ],
        learn: [
          ["OWASP Web Security Testing Guide", "https://owasp.org/www-project-web-security-testing-guide/"],
          ["OWASP ASVS", "https://owasp.org/www-project-application-security-verification-standard/"],
          ["PortSwigger Academy", "https://portswigger.net/web-security"]
        ],
        practice: [
          ["OWASP Juice Shop", "https://owasp.org/www-project-juice-shop/"],
          ["PortSwigger labs", "https://portswigger.net/web-security/all-labs"],
          ["Burp Suite Community", "https://portswigger.net/burp/communitydownload"]
        ],
        dos: ["Keep a clear scope document.", "Validate each finding.", "Explain impact and remediation."],
        donts: ["Do not test public targets without written permission.", "Do not include real personal data in reports.", "Do not exaggerate severity."],
        output: "A complete application security assessment report.",
        time: "5 hours"
      },
      {
        title: "API Security Capstone",
        goal: "Deliver a complete API security assessment with clear evidence.",
        topics: ["Endpoint inventory", "BOLA and BFLA", "JWT", "Data exposure", "Validation"],
        tasks: [
          "Choose an authorized API training application.",
          "Document endpoints, methods, roles, and expected permissions.",
          "Review authentication and authorization separately.",
          "Evaluate BOLA and BFLA using lab test accounts.",
          "Review JWT validation and token lifecycle.",
          "Review sensitive data exposure and input validation.",
          "Write a prioritized report with remediation and retest guidance."
        ],
        learn: [
          ["OWASP API Security Top 10", "https://owasp.org/www-project-api-security/"],
          ["OWASP Authorization Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"],
          ["JWT Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html"]
        ],
        practice: [
          ["OWASP crAPI", "https://github.com/OWASP/crAPI"],
          ["Postman", "https://learning.postman.com/"],
          ["PortSwigger Academy", "https://portswigger.net/web-security"]
        ],
        dos: ["Use test users with different permissions.", "Keep endpoint evidence organized.", "Include server-side remediation."],
        donts: ["Do not enumerate real customer records.", "Do not expose access tokens in screenshots.", "Do not claim authorization bypass without proof."],
        output: "A complete API security assessment report.",
        time: "5 hours"
      },
      {
        title: "Red Team Lab Capstone",
        goal: "Demonstrate disciplined and authorized security simulation.",
        topics: ["Rules of engagement", "Scope", "ATT&CK mapping", "Evidence", "Cleanup"],
        tasks: [
          "Choose a permitted TryHackMe or Hack The Box training exercise.",
          "Read the exercise rules and identify allowed targets.",
          "Define objectives, exclusions, and stop conditions.",
          "Map relevant concepts to MITRE ATT&CK.",
          "Complete the exercise within the platform's permitted boundaries.",
          "Record sanitized evidence and key observations.",
          "Clean up temporary resources and prepare a report."
        ],
        learn: [
          ["MITRE ATT&CK", "https://attack.mitre.org/"],
          ["NIST SP 800-115", "https://csrc.nist.gov/pubs/sp/800/115/final"],
          ["PTES", "http://www.pentest-standard.org/"]
        ],
        practice: [
          ["TryHackMe", "https://tryhackme.com/"],
          ["Hack The Box Academy", "https://academy.hackthebox.com/"]
        ],
        dos: ["Follow the lab's rules exactly.", "Keep evidence and notes.", "Explain defensive lessons from the exercise."],
        donts: ["Do not target systems outside the exercise.", "Do not retain other users' data.", "Do not present a training lab as a real client engagement."],
        output: "A sanitized Red Team lab report.",
        time: "4–5 hours"
      },
      {
        title: "Professional Security Reporting",
        goal: "Produce reports that a developer or security team can act on.",
        topics: ["Executive summary", "Severity", "Reproduction", "Root cause", "Remediation"],
        tasks: [
          "Review your previous web, API, and lab reports.",
          "Write a short executive summary for each.",
          "Include affected component and security impact.",
          "Write clear reproduction steps using sanitized test data.",
          "Add root cause and specific remediation.",
          "Include references and retest status.",
          "Remove secrets, personal data, and unnecessary sensitive details."
        ],
        learn: [
          ["FIRST CVSS", "https://www.first.org/cvss/"],
          ["NIST SP 800-115", "https://csrc.nist.gov/pubs/sp/800/115/final"],
          ["OWASP Testing Guide", "https://owasp.org/www-project-web-security-testing-guide/"]
        ],
        practice: [
          ["OWASP Juice Shop", "https://owasp.org/www-project-juice-shop/"],
          ["PortSwigger labs", "https://portswigger.net/web-security/all-labs"]
        ],
        dos: ["Write for both technical and non-technical readers.", "Use consistent severity reasoning.", "Make remediation actionable."],
        donts: ["Do not use sensational language.", "Do not include unverified impact.", "Do not publish confidential evidence."],
        output: "Three polished, sanitized security reports.",
        time: "4 hours"
      },
      {
        title: "CyberKit.js Release Preparation",
        goal: "Make your security tool easier to install, test, and understand.",
        topics: ["Node.js modules", "CLI", "Testing", "Dependency security", "Documentation"],
        tasks: [
          "Audit which features are actually implemented.",
          "Verify supported Node.js versions and package entry points.",
          "Test CLI arguments, errors, and exit codes.",
          "Run the automated test suite.",
          "Review dependency and secret-handling practices.",
          "Add examples for verified functionality.",
          "Document limitations, safe usage, and installation."
        ],
        learn: [
          ["Node.js documentation", "https://nodejs.org/docs/latest/api/"],
          ["npm package documentation", "https://docs.npmjs.com/"],
          ["NIST SSDF", "https://csrc.nist.gov/Projects/ssdf"]
        ],
        practice: [
          ["CyberKit.js repository", "https://github.com/affan80/CyberKit.js"],
          ["Node.js test runner", "https://nodejs.org/api/test.html"],
          ["npm package publishing guide", "https://docs.npmjs.com/creating-and-publishing-unscoped-public-packages/"]
        ],
        dos: ["Test installation in a clean environment.", "Document supported behavior.", "Keep a changelog and release notes."],
        donts: ["Do not advertise unfinished modules as working.", "Do not publish secrets or private test data.", "Do not release without checking package contents."],
        output: "A tested release candidate or a documented development milestone.",
        time: "4–5 hours"
      },
      {
        title: "Autopentester Architecture and Security Documentation",
        goal: "Explain your platform's architecture and security controls accurately.",
        topics: ["Authentication", "Authorization", "Execution isolation", "Evidence lifecycle"],
        tasks: [
          "Document the actual architecture and deployed components.",
          "Describe the authentication and authorization flow.",
          "Explain assessment scope enforcement.",
          "Document execution isolation and security boundaries.",
          "Describe evidence storage, integrity, and retention behavior.",
          "List implemented, tested, planned, and incomplete features separately.",
          "Add architecture diagrams and test evidence."
        ],
        learn: [
          ["OWASP ASVS", "https://owasp.org/www-project-application-security-verification-standard/"],
          ["NIST SSDF", "https://csrc.nist.gov/Projects/ssdf"],
          ["OWASP Authorization Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"]
        ],
        practice: [
          ["Autopentester repository", "https://github.com/affan80/Autopentester"],
          ["GitHub Markdown guide", "https://docs.github.com/en/get-started/writing-on-github"]
        ],
        dos: ["Document actual behavior and tested guarantees.", "Use diagrams to clarify trust boundaries.", "List known limitations openly."],
        donts: ["Do not describe planned controls as deployed.", "Do not publish credentials or internal secrets.", "Do not claim isolation without tests."],
        output: "An accurate architecture and security design document.",
        time: "4–5 hours"
      },
      {
        title: "Cybersecurity Portfolio Website",
        goal: "Build a professional website that demonstrates your real capabilities.",
        topics: ["Information architecture", "Case studies", "Accessibility", "Deployment"],
        tasks: [
          "Create Home, About, Skills, Projects, Research, Lab, Resume, and Contact sections.",
          "Write project case studies with your actual contributions.",
          "Show sanitized screenshots, diagrams, and reports.",
          "Link GitHub and TryHackMe profiles.",
          "Check mobile responsiveness and accessibility.",
          "Deploy the site using GitHub Pages or Vercel.",
          "Test every link and remove placeholder content."
        ],
        learn: [
          ["MDN HTML", "https://developer.mozilla.org/en-US/docs/Web/HTML"],
          ["MDN accessibility", "https://developer.mozilla.org/en-US/docs/Web/Accessibility"],
          ["GitHub Pages", "https://pages.github.com/"]
        ],
        practice: [
          ["GitHub Pages quickstart", "https://docs.github.com/en/pages/quickstart"],
          ["Vercel", "https://vercel.com/"],
          ["GitHub portfolio repository", "https://github.com/affan80"]
        ],
        dos: ["Show evidence and explain your contribution.", "Keep project descriptions concise.", "Test the site on mobile."],
        donts: ["Do not publish private client or lab data.", "Do not claim team work as solely your contribution.", "Do not list skills you cannot demonstrate."],
        output: "A deployed and tested cybersecurity portfolio.",
        time: "4–5 hours"
      },
      {
        title: "Technical Interview Preparation",
        goal: "Prepare to explain cybersecurity fundamentals and your own projects.",
        topics: ["Networking", "Linux and Windows", "Web and API security", "Tools and projects"],
        tasks: [
          "Prepare answers to 30 cybersecurity interview questions.",
          "Review TCP, DNS, HTTP, HTTPS, and TLS.",
          "Review Linux users, permissions, services, and logs.",
          "Review Windows security and event logs.",
          "Explain common web and API vulnerabilities.",
          "Explain SAST, DAST, SCA, SIEM, and vulnerability reporting.",
          "Practice explaining your projects and their limitations.",
          "Complete a mock technical interview."
        ],
        learn: [
          ["OWASP Top 10", "https://owasp.org/www-project-top-ten/"],
          ["MITRE ATT&CK", "https://attack.mitre.org/"],
          ["Microsoft Learn", "https://learn.microsoft.com/en-us/training/"]
        ],
        practice: [
          ["TryHackMe", "https://tryhackme.com/"],
          ["Hack The Box Academy", "https://academy.hackthebox.com/"],
          ["GitHub Skills", "https://skills.github.com/"]
        ],
        dos: ["Explain concepts in your own words.", "Use project examples.", "Admit when you do not know something."],
        donts: ["Do not memorize answers without understanding.", "Do not exaggerate your experience.", "Do not claim tools you have never used."],
        output: "A 30-question interview bank and mock interview review.",
        time: "3–4 hours"
      },
      {
        title: "Resume and Internship Applications",
        goal: "Prepare targeted, truthful applications for AppSec and VAPT internships.",
        topics: ["ATS resume", "Project achievements", "Job descriptions", "Application tracking"],
        tasks: [
          "Create an AppSec-focused resume.",
          "Create a Red Team or VAPT-focused resume.",
          "Describe projects with concrete contributions and evidence.",
          "Remove unverified claims and exaggerated skills.",
          "Find relevant internships in India and remote locations.",
          "Compare each role's requirements with your demonstrated skills.",
          "Tailor your resume and record application status."
        ],
        learn: [
          ["Harvard resume guide", "https://careerservices.fas.harvard.edu/resources/create-a-resume/"],
          ["LinkedIn job search", "https://www.linkedin.com/help/linkedin/answer/a507508"],
          ["GitHub profile documentation", "https://docs.github.com/en/account-and-profile"]
        ],
        practice: [
          ["LinkedIn Jobs", "https://www.linkedin.com/jobs/"],
          ["Internshala", "https://internshala.com/"],
          ["Wellfound", "https://wellfound.com/jobs"],
          ["Naukri", "https://www.naukri.com/"]
        ],
        dos: ["Tailor your resume to each role.", "Use project evidence instead of invented employment.", "Track deadlines and follow-ups."],
        donts: ["Do not fabricate certifications or work history.", "Do not apply without checking eligibility.", "Do not include sensitive lab credentials."],
        output: "Two targeted resumes and an internship application tracker.",
        time: "4 hours"
      },
      {
        title: "Internship Campaign and Final Review",
        goal: "Start a consistent application process and plan the next learning cycle.",
        topics: ["Role shortlist", "Eligibility", "Follow-ups", "Continuous improvement"],
        tasks: [
          "Build a shortlist of 20 relevant internship opportunities.",
          "Check eligibility, location, skills, and deadlines.",
          "Submit at least five carefully tailored applications.",
          "Record company, role, date, source, and application status.",
          "Prepare appropriate follow-up messages.",
          "Review completed roadmap tasks and identify weak areas.",
          "Choose three skills to improve over the next month.",
          "Schedule regular practical lab sessions."
        ],
        learn: [
          ["LinkedIn Jobs", "https://www.linkedin.com/jobs/"],
          ["Internshala", "https://internshala.com/"],
          ["Harvard career resources", "https://careerservices.fas.harvard.edu/"]
        ],
        practice: [
          ["Wellfound", "https://wellfound.com/jobs"],
          ["Naukri", "https://www.naukri.com/"],
          ["Y Combinator Jobs", "https://www.ycombinator.com/jobs"],
          ["GitHub portfolio", "https://github.com/affan80"]
        ],
        dos: ["Apply to roles that match your current level.", "Track every application.", "Continue improving your portfolio after applying."],
        donts: ["Do not mass-send unreviewed applications.", "Do not pay anyone for a promised internship.", "Do not stop learning while waiting for replies."],
        output: "20-role shortlist, five submitted applications, and a next-month learning plan.",
        time: "3–4 hours"
      }
    ]
  }
};

const phase = Number(document.body.dataset.phase);
const config = roadmap[phase];
const storageKey = "cyber-roadmap-phase-" + phase;

function getProgress() {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "{}");
  } catch {
    return {};
  }
}

async function saveProgress(data) {
  localStorage.setItem(storageKey, JSON.stringify(data));
  if (window.CyberVaultDB) {
    try {
      const db = await window.CyberVaultDB.open();
      await window.CyberVaultDB.put(db, "records", {
        id: storageKey,
        kind: "roadmap-phase-progress",
        phase,
        progress: data,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Could not mirror phase progress to local backup storage.", error);
    }
  }
}

async function initializeProgress() {
  try {
    const db = await window.CyberVaultDB.open();
    const stored = await window.CyberVaultDB.get(db, "records", storageKey);
    if (stored && stored.progress && typeof stored.progress === "object") {
      // Restored IndexedDB data is authoritative over a stale localStorage copy.
      localStorage.setItem(storageKey, JSON.stringify(stored.progress));
    } else {
      // Preserve progress created by older CyberVault versions.
      const legacy = getProgress();
      if (Object.keys(legacy).length) {
        await window.CyberVaultDB.put(db, "records", {
          id: storageKey,
          kind: "roadmap-phase-progress",
          phase,
          progress: legacy,
          updatedAt: new Date().toISOString()
        });
      }
    }
  } catch (error) {
    console.warn("Phase progress backup integration is unavailable; local progress remains usable.", error);
  }
  renderDays();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

function resourceLinks(items) {
  return items.map(([label, url]) =>
    `<a class="resource-link" href="${url}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)} ↗</a>`
  ).join("");
}

function renderDays() {
  const root = document.getElementById("days");
  const saved = getProgress();

  root.innerHTML = config.days.map((day, index) => {
    const dayNumber = (phase - 1) * 10 + index + 1;
    const tasks = day.tasks.map((task, taskIndex) => {
      const key = `${dayNumber}-${taskIndex}`;
      return `
        <label class="check-item">
          <input type="checkbox" data-key="${key}" ${saved[key] ? "checked" : ""}>
          <span>${escapeHTML(task)}</span>
        </label>`;
    }).join("");

    return `
      <article class="day-card">
        <div class="day-head">
          <div class="day-number">DAY ${String(dayNumber).padStart(2, "0")} · ${escapeHTML(day.time)}</div>
          <h2>${escapeHTML(day.title)}</h2>
          <p class="muted">${escapeHTML(day.goal)}</p>
          ${day.topics.map(t => `<span class="tag">${escapeHTML(t)}</span>`).join("")}
        </div>

        <div class="day-body">
          <h3>Learning objectives</h3>
          <p class="muted">Understand these topics before moving to the practical exercises.</p>
          <ul>${day.topics.map(t => `<li>${escapeHTML(t)}</li>`).join("")}</ul>

          <h3>Daily task checklist</h3>
          ${tasks}

          <div class="content-grid">
            <section class="resource-card">
              <h3>📘 Learning resources</h3>
              <p>Use these to understand the concepts and technical background.</p>
              ${resourceLinks(day.learn)}
            </section>
            <section class="resource-card">
              <h3>🧪 Hands-on practice</h3>
              <p>Use these labs and tools to apply what you have learned.</p>
              ${resourceLinks(day.practice)}
            </section>
          </div>

          <div class="do-dont">
            <section class="do-box">
              <h3>✓ Do</h3>
              <ul>${day.dos.map(x => `<li>${escapeHTML(x)}</li>`).join("")}</ul>
            </section>
            <section class="dont-box">
              <h3>✕ Don't</h3>
              <ul>${day.donts.map(x => `<li>${escapeHTML(x)}</li>`).join("")}</ul>
            </section>
          </div>

          <div class="deliverable">
            <strong>Expected deliverable</strong>
            <p>${escapeHTML(day.output)}</p>
          </div>
        </div>
      </article>`;
  }).join("");

  root.querySelectorAll("input[type=checkbox]").forEach(input => {
    input.addEventListener("change", async () => {
      const data = getProgress();
      data[input.dataset.key] = input.checked;
      await saveProgress(data);
      await updateProgress();
    });
  });

  updateProgress();
}

async function updateProgress() {
  const saved = getProgress();
  const totalTasks = config.days.reduce((sum, day) => sum + day.tasks.length, 0);
  const completedTasks = Object.entries(saved).filter(([key, value]) => key !== "__completedDays" && Boolean(value)).length;
  const completedDays = config.days.filter((day, index) => {
    const dayNumber = (phase - 1) * 10 + index + 1;
    return day.tasks.every((_, taskIndex) => saved[`${dayNumber}-${taskIndex}`]);
  }).length;

  // Keep the dashboard's phase summary in sync with the checklist state.
  if (saved.__completedDays !== completedDays) {
    await saveProgress({...saved, __completedDays: completedDays});
  }

  const percent = Math.round(completedTasks / totalTasks * 100);

  document.getElementById("progressPercent").textContent = percent + "%";
  document.getElementById("progressFill").style.width = percent + "%";
  document.getElementById("completedTasks").textContent = `${completedTasks} / ${totalTasks}`;
  document.getElementById("completedDays").textContent = `${completedDays} / 10 days`;
}

function resetPhase() {
  if (confirm("Are you sure you want to reset this phase's progress?")) {
    localStorage.removeItem(storageKey);
    window.CyberVaultDB.open().then(db => window.CyberVaultDB.delete(db, "records", storageKey)).catch(error => console.warn("Could not clear the phase backup record.", error));
    renderDays();
  }
}

document.getElementById("phaseTitle").textContent = config.name;
document.getElementById("phaseSubtitle").textContent = config.subtitle;
document.getElementById("phaseLabel").textContent = `PHASE 0${phase} · DAYS ${(phase - 1) * 10 + 1}–${phase * 10}`;

document.getElementById("resetButton").addEventListener("click", resetPhase);

initializeProgress();

