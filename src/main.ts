import type { Player, Room } from "./models";
import { HomePresenter } from "./presenters/home.presenter";
import { LobbyPresenter } from "./presenters/lobby.presenter";
import { MatchPresenter } from "./presenters/match.presenter";
import { ModeSelectPresenter } from "./presenters/mode-select.presenter";
import { RegisterPresenter } from "./presenters/register.presenter";
import { WelcomePresenter } from "./presenters/welcome.presenter";
import { PlayerService } from "./services/player.service";
import { RoomService } from "./services/room.service";
import { HomeView } from "./views/home.view";
import { LobbyView } from "./views/lobby.view";
import { MatchView } from "./views/match.view";
import { ModeSelectView } from "./views/mode-select.view";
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
  const roomService = new RoomService();

  const showRegister = (): void => {
    const registerView = new RegisterView(appContainer);
    const registerPresenter = new RegisterPresenter(
      registerView,
      playerService,
      (player) => showHome(player)
    );
    registerPresenter.init();
  };

  const showMatch = (room: Room, player: Player): void => {
    const matchView = new MatchView(appContainer);
    const matchPresenter = new MatchPresenter(matchView, room, player.id, () => {
      void roomService.leaveRoom();
      showHome(player);
    });
    matchPresenter.init();
  };

  const showLobby = (room: Room, player: Player): void => {
    const lobbyView = new LobbyView(appContainer);
    const lobbyPresenter = new LobbyPresenter(lobbyView, room, player, roomService, {
      onLeave: () => showHome(player),
      onStartMatch: (activeRoom) => showMatch(activeRoom, player),
    });
    void lobbyPresenter.init();
  };

  const showModeSelect = (player: Player): void => {
    const modeSelectView = new ModeSelectView(appContainer);
    const modeSelectPresenter = new ModeSelectPresenter(modeSelectView, {
      onSelectMode: async (mode) => {
        if (mode !== "normal") {
          modeSelectView.showError("Por el momento solo está disponible el modo Normal.");
          return;
        }

        try {
          const room = await roomService.createRoom(player, mode);
          showLobby(room, player);
        } catch (err) {
          modeSelectView.showError(String(err));
        }
      },
      onBack: () => showHome(player),
    });
    modeSelectPresenter.init();
  };

  const showHome = (player: Player): void => {
    const homeView = new HomeView(appContainer);
    const homePresenter = new HomePresenter(homeView, player, playerService, {
      onCreateMatch: (currentPlayer) => showModeSelect(currentPlayer),
      onJoinMatch: async (currentPlayer, roomCode) => {
        try {
          const room = await roomService.joinRoom(currentPlayer, roomCode);
          showLobby(room, currentPlayer);
        } catch (err) {
          homeView.showError(String(err));
        }
      },
      onJoinWithQr: () => {
        homeView.showError("Escáner QR de cámara listo para integrarse en Android.");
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
