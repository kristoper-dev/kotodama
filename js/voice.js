// Turns speech into text with the browser's own speech recognition. Knows nothing about the quest.
// It only listens after a button press, and every way it can fail ends in a plain message.

export const NOT_HEARD = 'I did not hear anything. Press Speak and try again, or type.';
const PROBLEMS = {
  'not-allowed': 'The microphone is not allowed here. You can type instead.',
  'service-not-allowed': 'Voice input is not allowed here. You can type instead.',
  'audio-capture': 'No microphone was found. You can type instead.',
  'no-speech': NOT_HEARD,
  network: 'This browser could not reach its speech service. You can type instead.',
  'language-not-supported': 'This browser cannot understand spoken Japanese. You can type instead.',
};
const OTHER_PROBLEM = 'Voice input did not work this time.';

// The browser's own words, for problems we have no message for. They say what to fix.
const reason = (code, message) => [code, message].filter(Boolean).join(': ').slice(0, 160);

// onState(listening), onPartial(text so far), onHeard([best guess, next guess, ...]), onProblem(message, the browser's own reason or '')
export function createVoice({ onState, onPartial, onHeard, onProblem }) {
  const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
  let current = null;
  let simple = false; // after an unexplained failure, ask the browser for less next time

  function unexplained(why) {
    simple = true;
    onProblem(OTHER_PROBLEM, why);
  }

  function finish(session) {
    if (current !== session) return false; // an old one, already cancelled
    current = null;
    onState(false);
    return true;
  }

  function start() {
    if (!Recognition || current) return;
    let session;
    try {
      session = new Recognition();
      session.lang = 'ja-JP';
      session.interimResults = !simple;
      session.maxAlternatives = simple ? 1 : 5;
      let latest = [];
      session.onresult = (e) => {
        if (current !== session) return;
        const results = [...e.results];
        latest = results.length === 1
          ? [...results[0]].map((guess) => guess.transcript)
          : [results.map((r) => r[0].transcript).join(' ')];
        onPartial(latest[0]);
      };
      session.onerror = (e) => {
        if (e.error === 'aborted' && current !== session) return;
        if (!finish(session)) return;
        if (PROBLEMS[e.error]) onProblem(PROBLEMS[e.error], '');
        else unexplained(reason(e.error, e.message));
      };
      session.onend = () => {
        if (!finish(session)) return;
        if (latest.some((guess) => guess.trim())) onHeard(latest);
        else onProblem(PROBLEMS['no-speech'], '');
      };
      current = session;
      onState(true);
      session.start();
    } catch (error) {
      console.warn(error);
      if (session) finish(session);
      unexplained(reason(error.name, error.message));
    }
  }

  return {
    supported: Boolean(Recognition),
    get listening() { return current !== null; },
    start,
    stop() { current?.stop(); }, // finish now and use what was heard
    cancel() { const session = current; if (session && finish(session)) session.abort(); }, // forget it
  };
}
