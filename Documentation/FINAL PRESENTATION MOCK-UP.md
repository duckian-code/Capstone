Slide 1  - Introduce Yourself and Causerie
* Introduce yourself
* Connect my own language-learning experience to gap between study and USE
* Explain intended audience (intermediate to advanced, but can still be used by beginners)
* Introduce 3 pillars: conversation, contextual support, proficiency reflection

Slide 1.5 - Guided onboarding helps new learners find their footing
First feature to introduce. 
Video of onboarding steps and walking through application
* Before anyone can benefit from the tools I made, they need to know how to use it
* Once the learner is oriented, they can start their first conversation with some additional onboarding to help learn new features
* UX was very difficult for this, and this feature required the most revision through user testing, but the final design is very effective

Let's get right into how the application works

Slide 2 - Pillar 1 conversation
Video shows creating thread, sending a short message, and Dot's response.
* Explain each step
* BEFORE PLAYBACK, EXPLAIN BRIEFLY WHAT TO EXPECT

Slide 3 - Pillar 2 supporting features
Video shows user opening feedback, looking at correction, looking up word, creating quick sticky
* Keep things short and mnemonic cause nobody else speaks french
* EXPLAIN HOW RESEARCH INFLUENCED THE FEATURE

Slide 3.5 - Introduce CEFR
 * Before I introduce the final pillar, I need to tell you how proficiency is measured
CEFR graphic showing tiers
* Beginner, intermediate, advanced
* Causerie supports A1 to C1 - Beginner to Proficient

Slide 4 - Pillar 3 proficiency reflection
Video shows opening proficiency test, answering a question, clicking next
Cut to a completed assessment with the displayed score.
* Explain result and how this helps the user

"Those are the main pillars of the application, now let me show you how I connected them"

Slide 5 - Technologia
Simple architecture diagram - NO WALL OF LOGOS
React/TS - interface
Tauri/Rust - Desktop/underlaying logic
SQLite: persistence (conversations, preferences, etc)
OpenAI/WiktAPI: external services for conversation/word lookups
XState/PixiJS as state management
BRIEFLY Vite as development/build tool

Slide 6 - What I learned
"One of the biggest challenges was coordinating React, mascot behavior, AI requests, and persistent states"

Initial approach 
- prototype each component as a module and interface them together with helpers

Unexpected challenge 
- was very difficult to scale up to the full app size

Addressed by 
- clustering modules together and layering application functions dynamically

Slide 7 - What's the point?
Return to motive - "Started Causerie to give a safe, accessible, and low cost place for practicing foreign languages"

Summarize delivered experience - "Topic based conversations, learning tools, and proficiency to assist in reflection"

Explain impact - "For me, this application has already helped me improve my capabilities, and I plan on sharing it with like-minded individuals to help them as well"

"Thank you for listening. I'm happy to take your questions now"

PREPARED Q/A
AI Usage
What you would change
Assessment design
Main technical challenge


## FEEDBACK YES YES YES
Presentation Improvement Notes:
1. Tell story of development
	* Slide 1 (intro)
		* "I'm a linguistics nerd, been studying French for 12 years. I've tried tons of apps to help my learning, but they always seem to have some holes in them. Causerie was built to fill those holes"
	* SEPARATE DEVELOPMENT PROCESS INTO NEW SLIDE ✅
		* Started off prototyping, then stitched them together, then built the application and tested every step of the way with a single thought: "Does this application fill my needs"
		* I have read, edited, and/or approved EVERY line of code in Causerie. Agentic Coding was used to help push through road blocks and (eventually) automate repetitive tasks like writing React components 
		* Git versioning - used it to separate implementations and have an always user-ready state for user testing
		* Trello helped me organize implementation details, improvements, and bug fixes
	* Slide 8? (dev)
		* Design Philosophy -> I can tell you what any line of code does and how it interfaces with everything
		* I used AI very sparsely in the beginning, handwriting the initial prototypes
		* Mid dev phases used AI to help write components, but I still wrote every single line
		* End dev phase I used AI to automate improvements and bug fixes according to strict guidelines I made over the development cycle
2. What did you learn (biggest challenge)
	* Slide 2 (onboarding)
		* USERS DON'T READ
			* Changed onboarding to show instead of tell
	* Slide 3 (conversation pillar)
		* Initial UI layout was confusing
			* Changed layout to be more intuitive
	* Slide 4 (support pillar)
		* lots of features, how do you teach how to use them
			* Added onboarding feature
	* Slide 6 (reflection pillar)
		* proficiency tests are hard to make
			* dedicated an entire week to design and make test questions with AI
3. More personal (what did you learn??)
	* My development was driven by sheer spite for how little software there is for independent language acquisition. LLMs let me enable you to talk to people without talking to people
4. Live demo AND show the application (demo it while giving an overview)
	* This application is available to download at ???
	* I'm not done making Causerie, and I will continue to refine it after Capstone
5. Give breaks the presentation (TAKE TIME TO BREATHE YOU GOTTA LOT TO SAY)
	* Work breaks into the actual speech


FAC125 Demo Notes:
+ (prof) Credibility is VERY strong (very good)!
+ (prof/cisco) Pathos at beginning was GOOD with (holes but Causerie)
+ (prof) Logos/pathos/ethos good
+ (prof) Presentation adequately showed how much work it took (introducing challenges throughout notable)

- (prof) Reduce time down a little bit (more efficient demo, more efficient transition)
- (prof) [OPTIONAL/ALTERNATE] save time by having an audience member prime a question that answers
- (me/prof) [CRITICAL] FIX THE VIDEOS AND PRACTICE TIMING WITH THEM

### Vocal Component FULL VERSION





#### Alternates
**ALTERNATE TRANSITIONS FOR CHALLENGES TO Q/A**
Ethos -> "The refinements I'm proudest of came from watching people use Causerie and seeing where they got stuck. That's how I learned what needed to change"  
  
*Comedic Philosophy Oriented -> "My toughest tester was the one who kept asking 'Would I really use this?' Unfortunately, she was also the one writing the source code"*  
  
Comedic Dev Oriented -> "The last thing I learned was that 'I'll make one more small change' is a very flexible unit of time"