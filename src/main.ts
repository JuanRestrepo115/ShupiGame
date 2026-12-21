import type { Player } from "./models";
import { HomePresenter } from "./presenters/home.presenter";
import { RegisterPresenter } from "./presenters/register.presenter";
import { WelcomePresenter } from "./presenters/welcome.presenter";
import { PlayerService } from "./services/player.service";
import { HomeView } from "./views/home.view";
import { RegisterView } from "./views/register.view";
import { WelcomeView } from "./views/welcome.view";

/**
 * Application entry point and screen navigation coordinator.
 */
window.addEventListener("DOMContentLoaded", () => {
  const appContainer = document.querySelector<HTMLElement>("#app");
  if (!appContainer) {
    throw new Error("Root #app container not found");
  }

  const playerService = new PlayerService();

  const showRegister = (): void => {
    const registerView = new RegisterView(appContainer);
    const registerPresenter = new RegisterPresenter(
      registerView,
      playerService,
      (player) => showHome(player)
    );
    registerPresenter.init();
  };

  const showHome = (player: Player): void => {
    const homeView = new HomeView(appContainer);
    const homePresenter = new HomePresenter(homeView, player, playerService, {
      onCreateMatch: (currentPlayer) => {
        console.log("Create Match requested by:", currentPlayer.name);
      },
      onJoinMatch: (currentPlayer, roomCode) => {
        console.log("Join Match requested:", currentPlayer.name, "->", roomCode);
      },
      onResetProfile: () => showRegister(),
      onOpenSettings: () => {
        console.log("Configuración abierta (próxima vista)");
      },
    });
    homePresenter.init();
  };

  const welcomeView = new WelcomeView(appContainer);
  const welcomePresenter = new WelcomePresenter(welcomeView, () => {
    const savedPlayer = playerService.getSavedPlayer();
    if (savedPlayer) {
      showHome(savedPlayer);
    } else {
      showRegister();
    }
  });

  welcomePresenter.init();
});
