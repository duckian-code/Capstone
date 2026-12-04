from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from PIL import Image
from pathlib import Path
import json
OUT=Path('/home/anabelle/Neumont/Capstone/Documentation/Presentation Starter')
P=Presentation(); P.slide_width=Inches(13.333333); P.slide_height=Inches(7.5)
C={'bg':'353338','surface':'494249','soft':'524A51','white':'FAF2F4','muted':'D4C4C9','pink':'E6A6B5','peach':'F1C899','ink':'41252E','border':'776971'}
def rgb(c): return RGBColor.from_string(C.get(c,c))
def shape(s,x,y,w,h,fill='surface',kind=MSO_SHAPE.ROUNDED_RECTANGLE,line=None):
 q=s.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h)); q.fill.solid(); q.fill.fore_color.rgb=rgb(fill)
 if line: q.line.color.rgb=rgb(line)
 else: q.line.fill.background()
 if kind==MSO_SHAPE.ROUNDED_RECTANGLE: q.adjustments[0]=0.13
 return q
def txt(s,t,x,y,w,h,size=24,color='white',bold=False,align=PP_ALIGN.LEFT):
 q=s.shapes.add_textbox(Inches(x),Inches(y),Inches(w),Inches(h)); f=q.text_frame; f.clear(); f.word_wrap=True
 f.margin_left=f.margin_right=Inches(.01); f.margin_top=f.margin_bottom=0
 for i,line in enumerate(t.split('\n')):
  p=f.paragraphs[0] if i==0 else f.add_paragraph(); p.text=line;p.font.name='Arial';p.font.size=Pt(size);p.font.bold=bold;p.font.color.rgb=rgb(color);p.alignment=align;p.space_after=Pt(5)
 return q
def line(s,x1,y1,x2,y2,color='pink',width=2):
 q=s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2));q.line.color.rgb=rgb(color);q.line.width=Pt(width);return q
def base(n,section,title=None):
 s=P.slides.add_slide(P.slide_layouts[6]);s.background.fill.solid();s.background.fill.fore_color.rgb=rgb('bg')
 shape(s,.55,.43,.12,.17,'pink',MSO_SHAPE.OVAL)
 txt(s,section.upper(),.82,.4,11,.3,12,'muted',True)
 if title: txt(s,title,.65,.91,12,1.0,31,'white',True)
 txt(s,'CAUSERIE',.65,7.07,3,.2,10,'muted',True);txt(s,f'{n:02}',12.05,7.04,.6,.25,12,'muted',align=PP_ALIGN.RIGHT)
 return s
def notes(s,t): s.notes_slide.notes_text_frame.text=t
# Extract one animation frame from the project's sprite atlas; preserve pixel art.
im=Image.open('/home/anabelle/Neumont/Capstone/Causerie/public/assets/idle.png').convert('RGBA').crop((0,0,192,192));im=im.resize((768,768),Image.Resampling.NEAREST);im.save(OUT/'dot-frame.png')
s=base(1,'A place to practice')
txt(s,'Causerie',.72,1.43,8,1.1,68,'pink',True)
txt(s,'Language comes alive\nwhen you use it.',.77,2.8,8,1.5,36,'white',True)
txt(s,'Lily McClellan',.8,5.18,6,.5,22,'muted')
shape(s,9.15,1.7,3.3,4.7,'surface');s.shapes.add_picture(str(OUT/'dot-frame.png'),Inches(8.85),Inches(2.65),width=Inches(3.8))
shape(s,8.55,1.9,2.8,.72,'pink');txt(s,'Bonjour !',8.73,2.08,2.45,.4,24,'ink',True,PP_ALIGN.CENTER)
notes(s,'0:00–1:00 | INTRODUCTION\nIntroduce yourself and Causerie. Connect your experience studying languages to the gap between studying and using them. Intended primarily for intermediate and advanced learners, with guidance to help newcomers get started. Introduce conversation, contextual support, and proficiency reflection verbally.\nTRANSITION: Before those tools can help, the learner needs to feel comfortable getting started.')

def video(n,section,title,label,steps,accent='pink'):
 s=base(n,section,title)
 # 16:9 frame with deliberate, unmistakable recording placeholder.
 shape(s,.65,1.87,8.6,4.8375,'surface',line='border')
 shape(s,4.39,3.38,1.1,1.1,accent,MSO_SHAPE.OVAL)
 shape(s,4.79,3.70,.36,.42,'ink',MSO_SHAPE.RIGHT_TRIANGLE)
 txt(s,label,.95,4.85,8,.55,25,'white',True,PP_ALIGN.CENTER)
 txt(s,'Recording placeholder',1,5.51,7.9,.4,17,'muted',align=PP_ALIGN.CENTER)
 for i,(a,b) in enumerate(steps):
  yy=2.23+i*1.42
  shape(s,9.72,yy,.39,.39,accent,MSO_SHAPE.OVAL)
  txt(s,str(i+1),9.72,yy+.055,.39,.3,14,'ink',True,PP_ALIGN.CENTER)
  txt(s,a,10.29,yy,2.35,.45,23,'white',True)
  txt(s,b,10.29,yy+.48,2.35,.6,17,'muted')
 return s
s=video(2,'Getting started','Guided onboarding makes the first step approachable.','Your first moments in Causerie',[('Set up','Personalize'),('Explore','Find your tools'),('Begin','Start practicing')])
notes(s,'1:00–1:40 | ONBOARDING | Target recording: 20–25 seconds\nINTRODUCE: I designed onboarding to introduce Causerie gradually and help users find their footing.\nPLAY: Show two or three actual setup/guidance moments. Narrate the choices and one useful workspace tutorial cue; do not run the complete flow.\nHOLD: The aim is to make getting started approachable for people unfamiliar with the application. This is a design intention, not a measured usability claim.\nTRANSITION: Once oriented, the learner can start a conversation. End the clip in the workspace used in the next recording.\nPRODUCTION: Replace the marked frame with a 16:9 recording. Use on-click playback and live narration. Verify permissions and playback in Google Slides.')
s=video(3,'Pillar 01 / Conversation','A topic gives each conversation a purpose.','A conversation with Dot',[('Choose','A topic'),('Write','Your response'),('Connect','Dot replies')])
notes(s,'1:40–2:50 | CONVERSATION | Target recording: 45–50 seconds\nINTRODUCE: Watch how a topic becomes a conversation.\nPLAY: Create a prepared French thread, show its learning goals, send a short message, and show Dot thinking and responding. Explain the French exchange briefly in English.\nHOLD: Each thread keeps the conversation focused and gives the learner a place to use the language.\nTRANSITION: Unfamiliar words and mistakes become opportunities to learn.\nPRODUCTION: Replace placeholder with actual recording; preserve screen scale across demo clips. Clearly indicate any shortened AI wait. Use on-click playback, muted audio, and live narration.')
s=video(4,'Pillar 02 / Contextual support','Small learning moments stay close to the conversation.','Feedback, vocabulary, and stickies',[('Notice','Review feedback'),('Understand','Look up a word'),('Remember','Make a mnemonic')],'peach')
notes(s,'2:50–4:00 | CONTEXTUAL SUPPORT | Target recording: 50–55 seconds\nINTRODUCE: Here is how the learner works through a difficult moment.\nPLAY: Open feedback on a prepared message. Explain one correction. Look up a word, then create a short mnemonic sticky. Use a mnemonic understandable to non-French speakers.\nHOLD: Personal associations and memory cues influenced the sticky-note feature. Frame this as research-informed design, not proof of learning efficacy.\nTRANSITION: To understand the broader skill profile, first we need a little context about CEFR.\nPRODUCTION: Use actual interactions and slow enough cursor movement to follow. Keep explanations in narration, not overlaid paragraphs.')
s=base(5,'Understanding proficiency','CEFR gives language proficiency a shared scale.')
groups=[('Basic user',.8,'pink'),('Independent user',4.82,'peach'),('Proficient user',8.84,'pink')]
for name,x,col in groups: txt(s,name,x,2.06,3.68,.5,23,col,True,PP_ALIGN.CENTER)
levels=['A1','A2','B1','B2','C1','C2']
for i,l in enumerate(levels):
 x=.8+i*2.01; shape(s,x,2.91,1.7,1.37,'surface' if i==5 else ('soft' if i%2 else 'surface'),line='border' if i==5 else None)
 txt(s,l,x,3.23,1.7,.6,35,'muted' if i==5 else 'white',True,PP_ALIGN.CENTER)
line(s,.86,4.72,10.51,4.72,'peach',3);line(s,.86,4.6,.86,4.85,'peach',3);line(s,10.51,4.6,10.51,4.85,'peach',3)
txt(s,'French assessment: A1–C1',.85,5.12,10,.5,25,'peach',True)
notes(s,'4:00–4:30 | CEFR\nCEFR is the Common European Framework of Reference for Languages. Explain the progression from basic to independent to proficient use. The full framework has six levels, A1–C2. Causerie’s current French assessment covers A1–C1. The graphic is an ordered overview, not a claim that levels are equal learning distances.\nTRANSITION: Causerie uses this framework to describe separate skill estimates.\nSOURCE: Council of Europe, The CEFR Levels: https://www.coe.int/en/web/common-european-framework-reference-languages/level-descriptions\nSOURCE: Project Documentation/french-proficiency-source-guide.md and assessment implementation.')
s=video(6,'Pillar 03 / Proficiency reflection','A skill profile reveals what to practice next.','From a question to a skill profile',[('Reading','Understand'),('Vocabulary','Choose words'),('Grammar','Build meaning')],'peach')
notes(s,'4:30–5:30 | PROFICIENCY REFLECTION | Target recording: 30–35 seconds\nINTRODUCE: Different skills can develop at different rates.\nPLAY: Open the French assessment, answer one question, click next. Clearly cut to a completed assessment. Explain one real result and the separate reading, vocabulary, and grammar estimates.\nHOLD: Results help identify areas to practice. This is an estimate from draft questions, not certified CEFR placement. If showing placement progress, explain that it measures progress toward this test’s threshold, not percentage of a language mastered. Label demonstration data when applicable.\nTRANSITION: Those are the pillars; now let me show you how I connected them.\nPRODUCTION: Replace frame with actual video. Do not fabricate results or improvement trends.')
# Technology: editable shapes and connectors.
s=base(7,'How it works','Connected systems support the learning experience.')
def node(x,y,w,h,title,sub,col='pink'):
 shape(s,x,y,w,h,'surface');txt(s,title,x+.22,y+.16,w-.44,.45,18 if title=='React + TypeScript' else 22,col,True);txt(s,sub,x+.22,y+.7,w-.44,.75,18,'white')
# Draw edges first, so their ends sit under the nodes.
line(s,3.75,3.0,4.65,3.0,'pink');line(s,7.95,3,8.7,3,'peach');line(s,8.7,2.4,8.7,5.6,'peach');line(s,8.7,2.4,9.12,2.4,'peach');line(s,8.7,4,9.12,4,'peach');line(s,8.7,5.6,9.12,5.6,'peach');line(s,2.18,3.7,2.18,4.65,'pink')
node(.65,2.25,3.1,1.45,'React + TypeScript','Interface')
node(4.65,2.25,3.3,1.45,'Tauri + Rust','Desktop + logic')
node(.65,4.65,3.1,1.6,'XState + PixiJS','Behavior + rendering')
node(9.12,1.77,3.55,1.35,'SQLite','Local persistence','peach')
node(9.12,3.37,3.55,1.35,'OpenAI','AI interactions','peach')
node(9.12,4.97,3.55,1.35,'WiktAPI','Dictionary lookup','peach')
txt(s,'Vite · development & build',4.65,5.68,3.95,.5,17,'muted')
notes(s,'5:30–7:30 | TECHNOLOGY\nExplain the architecture through the message the audience just watched. React and TypeScript provide the interface; Tauri connects it to Rust application logic; SQLite stores conversations, preferences, and learning records. Rust communicates with external services including OpenAI and WiktAPI.\nXState coordinates mascot behavior and PixiJS renders Dot. They are associated with the frontend, rather than being a backend processing step. Vite supports development and building.\nThe connectors indicate major relationships, not an exhaustive execution sequence or strict dependency graph. All diagram components are editable.\nSuggested speaking beats: interface → application logic → persistence/services → mascot coordination. Consider simple reveals during refinement. Do not claim measured performance gains.\nTRANSITION: Connecting these pieces was also where I learned the most.')
s=base(8,'What I learned','Scaling Causerie changed how I organized it.')
# Abstract architecture evolution, explicitly conceptual rather than code evidence.
for x in [1.05,2.05,3.05]:
 for y in [2.65,3.65]: shape(s,x,y,.63,.63,'soft')
for x in [1.36,2.36,3.36]: line(s,x,3.3,x,3.65,'muted',1)
shape(s,4.43,3.12,.65,.55,'pink',MSO_SHAPE.RIGHT_ARROW)
for x,y in [(5.65,2.55),(6.75,2.8),(5.95,4),(7,4.1)]: shape(s,x,y,.65,.65,'soft')
for a,b,c,d in [(6,3.2,7.3,4.1),(7.1,3.45,6.25,4),(6.3,4,7.1,3.45),(6.3,2.9,6.9,3.1)]: line(s,a,b,c,d,'peach',2)
shape(s,8.25,3.12,.65,.55,'pink',MSO_SHAPE.RIGHT_ARROW)
for y in [2.65,3.4,4.15]:
 shape(s,9.58,y,2.5,.5,'soft')
 for xx in [9.82,10.57,11.32]: shape(s,xx,y+.12,.49,.26,'pink' if y==2.65 else 'peach')
for x,t in [(.8,'Prototype'),(5.05,'Integrate'),(9.35,'Reorganize')]:txt(s,t,x,5.1,3.3,.5,26,'white',True,PP_ALIGN.CENTER)
notes(s,'7:30–9:00 | RETROSPECTION\nUse your written experience from FINAL PRESENTATION MOCK-UP. Initial approach: prototype components as modules, then interface them through helpers. Unexpected challenge: scaling that approach to the full application. Response: cluster modules and organize application functions into layers.\nThe visual is a conceptual illustration of that story, not a measured architecture comparison. Before final delivery, add one concrete example to the narration and clarify what “layering application functions dynamically” meant in practice. Do not invent results.\nFinish positively with what the experience taught you about coordinating interface state, mascot behavior, AI requests, and persistence.\nTRANSITION: That work brought the original idea into a complete learning experience.')
s=base(9,'Practice / Support / Reflection','Causerie brings the learning experience together.')
for x,y,w,t,col in [(1,2.5,3.3,'Practice','pink'),(5.02,3.25,3.3,'Support','peach'),(9.04,2.5,3.3,'Reflect','pink')]:
 shape(s,x,y,w,1.05,col);txt(s,t,x,y+.29,w,.55,29,'ink',True,PP_ALIGN.CENTER)
line(s,4.3,3.02,5.02,3.77,'muted',2);line(s,8.32,3.77,9.04,3.02,'muted',2)
txt(s,'Thank you.',.8,5.55,7,.6,32,'white',True);txt(s,'Questions?',10.1,5.7,2.3,.4,21,'pink',align=PP_ALIGN.RIGHT)
notes(s,'9:00–10:00 | CONCLUSION\nReturn to your motivation: a welcoming, accessible place to practice foreign languages. Summarize the delivered experience verbally: topic-based conversations, contextual learning tools, and French proficiency reflection.\nExplain personal impact in your own words. Clarify whether improved capabilities refers to development, language learning, or both; do not claim measured learning outcomes without evidence. Mention your intention to share Causerie with like-minded learners. Thank the audience and invite questions.\n10:00–15:00 | Q&A\nPrepare answers about AI in the product versus AI development assistance; what you would change; assessment design and limitations; and the main technical challenge.\nREHEARSAL: Dress professionally, make eye contact, use natural humor, rehearse the full timing, and freeze the demonstrated build before presentation day. Keep local video files and still screenshots as fallbacks. Test embedded video playback on the actual account/setup. Do not assume Google Drive videos will work offline.')
P.core_properties.title='Causerie — Final Presentation Starter'
P.core_properties.author='Lily McClellan'
P.core_properties.subject='Nine-slide starter deck; editable diagrams and recording placeholders'
P.save(OUT/'Causerie - Final Presentation Starter.pptx')
manifest=[]
for i,s in enumerate(P.slides,1):
 text=' '.join(q.text for q in s.shapes if q.has_text_frame)
 manifest.append({'slide':i,'words':len(text.split()),'text':text,'notes':s.notes_slide.notes_text_frame.text})
(OUT/'slide-manifest.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps([{'slide':x['slide'],'words':x['words']} for x in manifest]))
