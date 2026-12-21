import { WelcomeView } from "../views/welcome.view";

/**
 * Presenter for the Welcome screen.
 * Connects user interactions in WelcomeView to navigation/app flow.
 */
export class WelcomePresenter {
  private view: WelcomeView;
  private onStart: () => void;

  constructor(view: WelcomeView, onStart: () => void) {
    this.view = view;
    this.onStart = onStart;
  }

  /**
   * Initializes the Welcome screen and binds UI events.
   */
  init(): void {
    this.view.render();
    this.view.onStartClick(() => {
      this.onStart();
    });
  }
}
