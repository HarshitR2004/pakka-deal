# Pakka Deal

**A voice game that teaches you to bargain, where asking as if you expect a "no" costs you money.**

Plenty of people know a price is too high and pay it anyway, because asking feels awkward. Reading tips doesn't fix that, since the hard part is saying it aloud to someone who is waiting for an answer. Pakka Deal lets you practise on Indian sellers who talk back, in 11 languages.


**[Play it now](https://pakka-deal-two.vercel.app)** on a laptop, with a microphone and headphones.

**[Watch the demo video](https://youtu.be/HpujGrKDm0Q)**

[![Watch the Pakka Deal demo video on YouTube](docs/images/demo.jpg)](https://youtu.be/HpujGrKDm0Q)

![The home screen, with six characters to play as and a choice of 11 languages](docs/images/start.png)

## What makes it different

**The seller hears how you ask.** Say "thoda kam ho sakta hai kya?" and you get half the discount that "thoda kam kar dijiye" would have earned. For example, offer a cheerful jacket seller ₹700 for a ₹1,200 jacket whose secret lowest price is ₹720:

| You say | He comes down to |
|---|---|
| "700 mein de dijiye" | ₹960 |
| "700... nahi toh koi baat nahi" | ₹1,080 |

- **Polite is not hesitant.** "Please", "ji" and "sorry" cost nothing. If the game isn't sure, it counts you as firm.
- **Only your words count.** Your accent, pauses and tone of voice are never judged.
- **Rudeness doesn't pay.** Insult the seller and he loses patience sooner. An insult on its own earns no discount. If you sound fed up, he answers more gently, at the same price.
- **You can fix a hesitant ask.** Ask for the same thing again without the doubt, and you get the other half.

After the round, the game shows the hesitant line that cost you most and lets you say it again like you mean it.

![The end of a round: 2 stars, the secret price, and the hesitant line that cost ₹110](docs/images/reveal.png)

## Bargain in your own language

Pick a language on the home screen: **Hindi, English, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu**. Every character speaks it, and you can mix in English as people do in a real market. The screens change to it too, in its own script. The street signs stay in Hindi, as part of the scenery.

![The home screen in Tamil](docs/images/tamil.png)

## How a round works

Choose one of six characters and enter the bazaar. The six sellers stand along one road, each in their own place, from a sabzi mandi to a glass office. Move between them with the buttons on either side or the arrow keys, and press **Start bargaining** when you reach the one you want.

1. The seller names a price. His mood is never shown, so you have to hear it in his voice.
2. You bargain by speaking. Make an offer, give a reason, or walk away with "rehne do, bhaiya" or the same in your language. You can walk away for a discount once per round.
3. When you like the price, press **Buy for ₹X** (**Rent** with the landlord, **Accept** with the HR manager). Speech never closes a deal, so a stray "theek hai" can't cost you.
4. You see his secret lowest price, his mood, the moment that decided the round, and your stars.

Any discount earns 1 star, 60% of the possible discount earns 2, and 80% earns 3.

| Mood | What you hear | What works |
|---|---|---|
| Cheerful | Jokes and a relaxed pace | An offer, then a reason, then walk away |
| Hurried | Fast, short lines | One clear offer, then walk away |
| Grumpy | Blunt words and complaints | A reason before you name a price, then walk away |

There are six levels, all open from the start:

| Level | You bargain over | Starts at | You practise |
|---|---|---|---|
| Sabzi seller | Tomatoes, 1 kg | ₹80 | Naming a price, then walking away |
| Jacket seller | A winter jacket | ₹1,200 | Hearing the mood, then choosing what to say |
| Auto driver | A ride to the station | ₹300 | Saying one clear thing, fast |
| Mobile shop | A second-hand phone | ₹12,000 | Giving specific reasons |
| Landlord | Monthly rent | ₹18,000 | Staying calm when the number is big |
| HR manager | A yearly salary offer | ₹6,00,000 | Asking for more instead of less |

![The auto driver on the city road, between the jacket seller and the mobile shop](docs/images/road.png)

**The last level turns the game around.** With the HR manager you push the number up, and the secret is the most she can pay. The skills you used to save ₹30 on tomatoes are the ones you need for your salary.

![A round with the jacket seller in the mall, with ₹100 off the price](docs/images/round.png)

## How it uses Sarvam

| Step | Sarvam model | What it does |
|---|---|---|
| Listen | Saaras v4 (`saaras:v4`, streaming, code-mixed) | Turns your language, with any English mixed in, into text while you speak |
| Listen to a line you say again | Sarvam Dictate (`dictate-v1`, streaming, code-mixed) | Writes down your second try after the round. The game reads the raw transcript, which keeps the hesitant words that tidied text can drop |
| Understand | Sarvam 105B (`sarvam-105b`) | Labels the line: offer, reason or walk-away, how strong the reason is, and whether it was hesitant |
| Sense the mood of your words | Sarvam Prism (`sarvam-prism`) | Tells whether the line was rude or frustrated |
| Reply | Sarvam 105B Conversations (`sarvam-105b-conversations`) | Writes the seller's next line in character |
| Speak | Bulbul v4 Flash (`bulbul:v4-flash`, streaming) | Says it in your language, with a different pace and delivery for each mood |

```mermaid
flowchart LR
    You([You speak]) --> Saaras[Saaras v4<br/>speech to text]
    Again([You say a line again]) --> Dictate[Sarvam Dictate<br/>raw transcript]
    Dictate --> Judge[Rules, then Sarvam 105B<br/>what did you say?]
    Dictate --> Prism
    Saaras --> Prism[Sarvam Prism<br/>rude or frustrated?]
    Prism --> Engine
    Judge --> Engine[Price engine<br/>plain Python]
    Engine --> Actor[105B Conversations<br/>the seller's words]
    Actor --> Bulbul[Bulbul v4 Flash<br/>the seller's voice]
    Bulbul --> Hear([You hear the seller])
```

**The AI never sets a price.** It says what your line means, and plain code in [`server/engine.py`](server/engine.py) works out the new price. Simple lines, such as a bare price or "rehne do", are read by rules without calling a model.

**Prism works beside the 105B model.** The game acts on its answer only when it is very sure, and never waits for it. If Prism is late, the round goes on without it.

**Every seller line is checked before it is spoken.** A line that names the wrong number, insults you, pushes you for a yes or slips into the wrong script is replaced with a prepared one. If the reply or the voice fails or is slow, a prepared line or recording takes its place.

You can talk over the seller, and he stops to listen.

## Run it

You need Python 3.12 or newer, Node.js 22 or newer, a microphone and a [Sarvam API key](https://indus.sarvam.ai/key-management). Headphones help, because they keep the seller's voice out of your mic.

**1. Get the code**

```bash
git clone https://github.com/HarshitR2004/pakka-deal.git
cd pakka-deal
python -m pip install -r requirements.txt
```

**2. Add two settings files**

`.env`, in the `pakka-deal` folder:

```text
SARVAM_API_KEY=your-key
```

`web/.env.local`:

```text
NEXT_PUBLIC_ROUND_URL=ws://localhost:8000/ws/round
```

**3. Build the web app.** Do this after step 2, because the address is built in.

```bash
cd web
npm install
npm run build
```

**4. Start the game**

```bash
cd ../server
python main.py
```

Open **http://localhost:8000** and allow the microphone. Use `localhost`, not `127.0.0.1`, which the server refuses. The first start records the sellers' common lines in all 11 languages with Bulbul, Hindi first. This uses Sarvam credits once, and the recordings are saved for later. You can play while it runs.

### Try it without a key

Leave out both settings files and run `npm run dev` in `web/`. Then open http://localhost:3000/play/1/?type to type your lines to a simpler stand-in seller. He answers in Hindi captions, with no voice and no AI.

### Tests

```bash
cd server
python -m unittest
```

The tests need no key and no network. The scripts in `server/checks/` test against the live Sarvam models, so they use credits. Run them from `server/`, for example `python -m checks.check_judge`.

## Where things are

```text
app.py, vercel.json  run the game on Vercel
server/
  main.py            the web server, with one WebSocket per round
  round_manager.py   runs a round: listen, judge, price, reply, speak
  moves.py           works out what the player said
  engine.py          price rules, with no AI
  replies.py         the seller's words, and the checks on them
  sarvam.py          every call to Sarvam
  characters/        one file per seller: prices, moods and voice
  languages/         one file per language: the sellers' lines and the words to listen for
  tests/             tests that need no key and no network
  checks/            tests against the live Sarvam models
web/src/
  app/               the home screen and /play/[level]
  components/        the characters, the road, the round and the reveal
  content/text/      the words on screen, one file per language
  lib/protocol.ts    the messages between browser and server
  mock/              the stand-in seller
```

Built with Python and FastAPI, and Next.js, React and Tailwind CSS. The page and the voice server run together on Vercel.

## Limits

- Outside Hindi, no native speaker has checked the wording yet.
- It is made for a laptop browser and has not been tested on phones.
- Most testing used recorded and computer-made voices, so real accents and noisy rooms may trip it up.
- One server runs up to three rounds at a time, to stay inside Sarvam's rate limit.
