export const STATE = {
  IDLE:                 'idle',
  WORKING:              'working',
  REQUESTING:           'requesting',
  WALKING_TO_OBSERVER:  'walking_to_observer',
  AWAITING_DECISION:    'awaiting_decision',
  WALKING_BACK:         'walking_back',
};

// States from which a server-pushed 'requesting' can interrupt
const INTERRUPTIBLE = new Set([STATE.IDLE, STATE.WORKING]);

export class Behaviour {
  constructor(agent) {
    this.agent = agent;
    this.state = STATE.IDLE;
    this._timer = 0;
    this._workTimer = 2 + Math.random() * 5;
  }

  get current() { return this.state; }

  transitionTo(newState) {
    this.state = newState;
    this._timer = 0;
    this.agent.onStateChange(newState);
  }

  update(dt, serverState) {
    this._timer += dt;

    // Server can push REQUESTING from idle or working at any time
    if (serverState === 'requesting' && INTERRUPTIBLE.has(this.state)) {
      this.transitionTo(STATE.REQUESTING);
      return;
    }

    switch (this.state) {
      case STATE.IDLE:
        if (this._timer > this._workTimer) {
          this.transitionTo(STATE.WORKING);
          this._workTimer = 4 + Math.random() * 8;
        }
        break;

      case STATE.WORKING:
        // idle drift after a long work session
        if (this._timer > 15 + Math.random() * 20) {
          this.transitionTo(STATE.IDLE);
          this._workTimer = 3 + Math.random() * 5;
        }
        break;

      case STATE.REQUESTING:
        // Brief pause, then start walking
        if (this._timer > 0.4) {
          this.transitionTo(STATE.WALKING_TO_OBSERVER);
          this.agent.startWalkToObserver();
        }
        break;

      case STATE.WALKING_TO_OBSERVER:
      case STATE.AWAITING_DECISION:
      case STATE.WALKING_BACK:
        // Driven by Agent._advancePath / decision callbacks
        break;
    }
  }

  onArriveAtObserver() {
    this.transitionTo(STATE.AWAITING_DECISION);
  }

  onDecision(approved) {
    this.agent.lastDecisionApproved = approved;
    this.transitionTo(STATE.WALKING_BACK);
    this.agent.startWalkBack();
  }

  onArriveAtDesk() {
    this.transitionTo(this.agent.lastDecisionApproved ? STATE.WORKING : STATE.IDLE);
    this._workTimer = 3 + Math.random() * 6;
  }
}
