from __future__ import annotations
from typing import Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="LegalMate AI API", version="1.0.0", description="Educational deterministic rule-based legal FAQ demonstration.")
app.add_middleware(CORSMiddleware, allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

DISCLAIMER = "Educational information only; not legal advice. Laws and procedures can change. Verify current information with official Indian government sources or a qualified legal professional."
CATEGORIES = ["Consumer Rights", "Cyber Crime Awareness", "Employment and Labour Basics", "Family Law Awareness", "Property and Rental Basics", "Fundamental Rights"]

RULES = [
 {"id":"RULE-CR-01","category":"Consumer Rights","title":"Defective product and seller refusal","conditions":["defective_product","seller_refusal"],"keywords":["defective","faulty","damaged","broken","seller refuses","refuses to repair","refund","replace"],"answer":"Keep the invoice, warranty and relevant messages. Send the seller a clear written complaint and retain proof of delivery. If unresolved, review the official National Consumer Helpline and consumer commission information to understand available grievance channels.","source":"https://consumerhelpline.gov.in/"},
 {"id":"RULE-CR-02","category":"Consumer Rights","title":"Misleading advertisement or unfair trade concern","conditions":["misleading_advertisement"],"keywords":["misleading advertisement","false claim","fake offer","unfair trade"],"answer":"Save the advertisement, transaction details and communications. Review official consumer protection resources and consider submitting a grievance through the National Consumer Helpline.","source":"https://consumerhelpline.gov.in/"},
 {"id":"RULE-CC-01","category":"Cyber Crime Awareness","title":"Suspected online financial fraud","conditions":["online_financial_fraud"],"keywords":["upi","unauthorized transfer","unauthorised transfer","online fraud","cyber fraud","money stolen","payment scam","bank fraud","fake kyc","phishing"],"answer":"Contact your bank or payment provider immediately using its official channel, preserve transaction IDs and messages, and report suspected cyber financial fraud promptly through the national cybercrime reporting portal or helpline 1930. Do not share OTPs, PINs or passwords.","source":"https://cybercrime.gov.in/"},
 {"id":"RULE-CC-02","category":"Cyber Crime Awareness","title":"Suspicious link or phishing attempt","conditions":["phishing_attempt"],"keywords":["phishing","fake link","suspicious link","fake kyc","otp link","password link"],"answer":"Do not open the link or provide credentials. If you already entered details, change affected passwords through the official website, contact the relevant bank or service provider, preserve evidence and report the incident through the national cybercrime portal.","source":"https://cybercrime.gov.in/"},
 {"id":"RULE-EL-01","category":"Employment and Labour Basics","title":"Delayed salary or unpaid wages","conditions":["salary_delay"],"keywords":["salary delayed","salary not paid","unpaid salary","wages not paid","pending salary","employer not paying"],"answer":"Keep your appointment letter, payslips, attendance records and written salary requests. Review your employment terms and seek guidance from the appropriate State or Central Labour Department because applicable rules depend on the employment context and current law.","source":"https://labour.gov.in/"},
 {"id":"RULE-FL-01","category":"Family Law Awareness","title":"Family dispute requiring legal support","conditions":["family_legal_issue"],"keywords":["divorce","maintenance","custody","domestic violence","family dispute","marriage dispute"],"answer":"Family-law outcomes depend on personal circumstances and applicable law. Preserve relevant documents and consider confidential advice from a qualified lawyer or the District Legal Services Authority. If anyone is in immediate danger, contact local emergency services.","source":"https://nalsa.gov.in/"},
 {"id":"RULE-PR-01","category":"Property and Rental Basics","title":"Landlord withholding security deposit","conditions":["deposit_dispute"],"keywords":["security deposit","rental deposit","landlord withholding","deposit not returned","tenant deposit"],"answer":"Review your rental agreement, move-in and move-out records, payment proof and written communications. Ask the landlord for an itemized explanation in writing. Rights and remedies vary with the agreement and applicable state law; consider local legal aid if unresolved.","source":"https://nalsa.gov.in/"},
 {"id":"RULE-FR-01","category":"Fundamental Rights","title":"General question about constitutional rights","conditions":["fundamental_rights_query"],"keywords":["fundamental right","constitutional right","right to equality","freedom of speech","article 14","article 19","article 21"],"answer":"The Constitution of India protects fundamental rights, but their scope and application depend on the facts and relevant constitutional provisions. Identify the right involved and consult the official Constitution text or qualified legal assistance for case-specific guidance.","source":"https://legislative.gov.in/constitution-of-india/"},
]

class AskRequest(BaseModel):
    question: str = Field(min_length=4, max_length=3000)
    category: Optional[str] = None

class FeedbackRequest(BaseModel):
    rule_id: Optional[str] = None
    helpful: bool
    message: Optional[str] = None

@app.get("/")
def root(): return {"name":"LegalMate AI API","status":"running","docs":"/docs"}

@app.get("/health")
def health(): return {"status":"healthy","service":"LegalMate AI API"}

@app.get("/api/health")
def api_health(): return health()

def extract_facts(question: str) -> list[str]:
    q=question.lower(); facts=[]
    groups={
      "defective_product":["defective","faulty","damaged","broken"],
      "seller_refusal":["seller refuses","refuses to repair","refuses to replace","seller denied","not accepting complaint"],
      "online_financial_fraud":["upi","unauthorized transfer","unauthorised transfer","online fraud","cyber fraud","money stolen","payment scam","bank fraud"],
      "phishing_attempt":["phishing","fake link","suspicious link","fake kyc","otp link"],
      "salary_delay":["salary delayed","salary not paid","unpaid salary","wages not paid","pending salary"],
      "family_legal_issue":["divorce","maintenance","custody","domestic violence","family dispute"],
      "deposit_dispute":["security deposit","rental deposit","landlord withholding","deposit not returned"],
      "fundamental_rights_query":["fundamental right","constitutional right","right to equality","freedom of speech","article 14","article 19","article 21"],
      "misleading_advertisement":["misleading advertisement","false claim","fake offer","unfair trade"],
    }
    for fact, terms in groups.items():
      if any(term in q for term in terms): facts.append(fact)
    return facts

def evaluate(question: str, category: Optional[str] = None):
    facts=extract_facts(question); q=question.lower(); trace=["Received the plain-language question.","Extracted facts using a deterministic keyword/phrase dictionary."]
    candidates=[]
    for rule in RULES:
      if category and category in CATEGORIES and rule["category"] != category: continue
      matched=[c for c in rule["conditions"] if c in facts]
      if len(matched)==len(rule["conditions"]): candidates.append((len(matched),rule))
    if not candidates:
      # Some single-condition categories can still match through a keyword when a category was selected.
      for rule in RULES:
        if category and category in CATEGORIES and rule["category"] != category: continue
        if any(k in q for k in rule["keywords"]): candidates.append((len(rule["conditions"]),rule))
    if candidates:
      candidates.sort(key=lambda x:(x[0],x[1]["id"]), reverse=True); rule=candidates[0][1]
      trace += [f"Checked rules in the selected scope ({category or 'all categories'}).",f"Matched {rule['id']} because its IF conditions were satisfied.","Selected the most specific matching rule and assembled its educational response."]
      return {"matched":True,"question":question,"category":rule["category"],"facts":facts,"rule":rule,"answer":rule["answer"],"trace":trace,"source_url":rule["source"],"disclaimer":DISCLAIMER}
    trace += ["Checked the active rule base.","No rule met its conditions; the system will not invent a legal answer."]
    return {"matched":False,"question":question,"category":category or "Unclassified","facts":facts,"rule":None,"answer":"No matching rule was found for this question. Try selecting a relevant category or rephrasing with specific facts. For a real legal issue, consult official sources or a qualified legal professional.","trace":trace,"source_url":None,"disclaimer":DISCLAIMER}

@app.post("/api/ask")
def ask(req: AskRequest): return evaluate(req.question,req.category)

@app.get("/api/categories")
def categories(): return {"categories":CATEGORIES}

@app.get("/api/rules")
def rules(category: Optional[str]=None):
    items=[r for r in RULES if not category or r["category"]==category]
    return {"count":len(items),"rules":items}

@app.get("/api/faqs")
def faqs(category: Optional[str]=None):
    items=[{"id":r["id"],"category":r["category"],"question":r["title"],"answer":r["answer"],"source_url":r["source"]} for r in RULES if not category or r["category"]==category]
    return {"count":len(items),"faqs":items}

@app.get("/api/stats")
def stats(): return {"categories":len(CATEGORIES),"active_rules":len(RULES),"matched_rules_demo":len(RULES),"engine":"Deterministic IF-THEN rule engine"}

@app.post("/api/feedback")
def feedback(req: FeedbackRequest): return {"received":True,"message":"Feedback recorded for this demo session.","rule_id":req.rule_id,"helpful":req.helpful}
