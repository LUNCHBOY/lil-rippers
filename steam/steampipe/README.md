# Lil Rippers SteamPipe & Partner Setup

## 1. Swapping the Production AppID
Run the turn-key release cutover script inside `steam/`:
```sh
npm run configure -- --app-id <YOUR_APP_ID> --server-url https://your-relay.example.com
npm run preflight -- --strict
```
This updates `steam/steam.config.json` and generates/updates `app_build_<appId>.vdf`, `depot_win64.vdf` (`appId + 1`), `depot_linux64.vdf` (`appId + 2`), and `depot_macos.vdf` (`appId + 3`).
Rebuild and stage with `npm run stage` before packaging and uploading.

## 2. Launch Options (Steamworks Partner -> Installation -> General)
- **Windows x64** (Depot `481`):
  - Executable: `Lil Rippers.exe`
  - Arguments: *(none required; supports `+connect_lobby <LOBBY_ID>`, `+room <CODE>`, and `--room=<CODE>` for friend invites)*
- **Linux x64 / Steam Deck** (Depot `482`):
  - Executable: `Lil Rippers.AppImage` *(or unpacked binary in `linux-unpacked/lil-rippers-desktop`)*
  - Steam Deck: automatically detects `SteamDeck=1` / Gamescope and defaults to fullscreen.
- **macOS Universal (arm64 + x64)** (Depot `483`):
  - Executable: `Lil Rippers.app/Contents/MacOS/Lil Rippers`
  - OS: `macOS`
  - Arguments: *(none required; supports `+connect_lobby <LOBBY_ID>`, `+room <CODE>`, and `--room=<CODE>` for friend invites)*
  - Code signing & Apple notarization env vars (when building signed macOS releases):
    - `CSC_LINK`: path or base64-encoded Developer ID Application `.p12` certificate
    - `CSC_KEY_PASSWORD`: password for the `.p12` certificate
    - `APPLE_ID`: Apple Developer account email
    - `APPLE_APP_SPECIFIC_PASSWORD`: app-specific password for `notarytool`
    - `APPLE_TEAM_ID`: 10-character Apple Developer Team ID

## 3. Steam Cloud (Remote Storage)
The desktop runtime writes atomic saves to `<userData>/saves/<steamAccountId>/save.json` with local backup `save.json.bak` and mirrors `save.json` via Steam Remote Storage API (`steamClient.cloud.writeFile('save.json', buf)`).

- Enable **Steam Cloud** in Partner Portal -> Application -> Steam Cloud.
- Suggested Byte Quota per user: **10 MB** (saves are typically < 50 KB).
- Suggested File Quota per user: **20**.
- Machine-local display preferences (`machine.json`) and logs (`logs/latest.log`) are excluded from Steam Cloud.
- On startup, conflicting disk vs Cloud saves are merged using `mergeEnvelopes()` so no progress is lost and shared milestones are never double-paid.

## 4. Rich Presence & Steam Lobbies
Set this localization token in Partner Portal -> Installation -> Rich Presence:
```
"lang"
{
  "english"
  {
    "tokens"
    {
      "#Status" "%status%"
    }
  }
}
```
Keys set by the desktop runtime:
- `steam_display`: `#Status` (cleared when empty)
- `status`: one of the statuses below
- `steam_player_group`: active 4–5 character room code (cleared when leaving a room)
- `steam_player_group_size`: active player count `1`–`20` (cleared when leaving a room)
- `connect`: `+room <CODE>` when inside a room (cleared when leaving a room)

Statuses sent by the game:
- `At Home`
- `Exploring <Place>`
- `Battling <Foe>`
- `Ranked Match`
- `In Room <CODE> (N/20)`

### Steam Lobbies & Join Flow
When hosting or joining an online room on Steam, the desktop runtime creates/updates a `FriendsOnly` Steam Lobby (`matchmaking.createLobby`) with:
- `setJoinable(open)`
- `mergeFullData({ room, mode, open, size })`

Inviting friends opens `overlay.activateInviteDialog(lobbyId)` (falling back to `lobby.openInviteDialog()` or `overlay.activateDialog(Dialog.Friends)`). Accepting a Steam invite works both:
- **In-game**: `SteamCallback.GameLobbyJoinRequested` joins the lobby, reads `lobby.getData('room')`, and routes the client into that room.
- **Cold launch / second instance**: parses `+connect_lobby <LOBBY_ID>` (or `+room <CODE>` / `--room=<CODE>`), joins the lobby, and routes straight into the room.

### Steam Stats (7 Integer Keys)
Configure these integer stats in Partner Portal -> Stats & Achievements -> Stats (default `0`, Aggregated/Increment as desired):

| Stat API Name | Source in Save | Description |
| --- | --- | --- |
| `STAT_BATTLES` | `stats.battles` | Total battles finished |
| `STAT_WINS` | `stats.wins` | Total battles won |
| `STAT_ONLINE_WINS` | `stats.onlineWins` | Total online battles won |
| `STAT_RING_OUTS` | `stats.ringOuts` | Rounds won by ring out |
| `STAT_PERFECT_GUARDS` | `stats.perfectGuards` | Total perfect blocks |
| `STAT_BEST_STREAK` | `stats.bestStreak` | Best win streak |
| `STAT_STAMPS` | count of `tour.cities[*].done > 0` | Passport city stamps earned |

## 5. Achievements (36 Total)
Generated directly from `game/js/rip/progress/steam.js` (single source of truth matching `game/js/rip/progress/achievements.js`).

| Steam API Name | Game ID | Display Name | Description | Coins |
| --- | --- | --- | --- | --- |
| `ACH_NOTODAY` | `notoday` | Not today | Make a perfect block | 30 |
| `ACH_WALL` | `wall` | Brick wall | Make 50 perfect blocks | 120 |
| `ACH_BOUNCER` | `bouncer` | Bouncer | Win 40 rounds by ring out | 60 |
| `ACH_PIECES` | `pieces` | In pieces | Break 10 Lil Rippers | 60 |
| `ACH_OUCH` | `ouch` | Ouch | Land a really big hit in 20 battles | 50 |
| `ACH_HAIR` | `hair` | By a hair | Win with hardly any health left | 50 |
| `ACH_NOTOVER` | `notover` | Not over | Win from 0 to 2 behind | 80 |
| `ACH_CLEAN` | `clean` | Clean sheet | Win without giving a point | 50 |
| `ACH_BEAT` | `beat` | On the beat | Rip perfectly 60 times | 60 |
| `ACH_EVENT` | `event` | Main event | Use a full special | 60 |
| `ACH_LOUD` | `loud` | Loud | Use your own move in 10 battles | 40 |
| `ACH_BUDDIES` | `buddies` | Buddies | Become Buddies with a Lil Ripper | 40 |
| `ACH_BEST` | `best` | Best friends | Become Best friends with a Lil Ripper | 100 |
| `ACH_FAMILY` | `family` | Family | Become Family with a Lil Ripper | 250 |
| `ACH_SHINY` | `shiny` | Shiny | Polish after 36 battles | 50 |
| `ACH_DREAM` | `dream` | It came true | Make a dream come true | 150 |
| `ACH_BRAVE` | `brave` | Up again | Lose 10 battles | 50 |
| `ACH_TWO` | `two` | Company | Own two Lil Rippers | 40 |
| `ACH_TINKER` | `tinker` | Tinkerer | Own 18 different parts | 80 |
| `ACH_ZOO` | `zoo` | Full box | Own twelve kinds of Lil Ripper | 400 |
| `ACH_PEOPLE` | `people` | Well met | Beat 12 different Big Rippers | 80 |
| `ACH_CUP1` | `cup1` | First Cup | Win the First Cup | 80 |
| `ACH_CUP2` | `cup2` | Big Cup | Win the Big Cup | 150 |
| `ACH_CUP3` | `cup3` | Top Cup | Win the Top Cup | 300 |
| `ACH_CHAMPION` | `champion` | World Champion Ripper | Win the World Championship | 3000 |
| `ACH_HELLO` | `hello` | Hello | Finish an online battle | 60 |
| `ACH_REGULAR` | `regular` | Regular | Finish 10 online battles | 120 |
| `ACH_ALL` | `all` | Everybody | Own all 50 kinds of Lil Ripper | 1000 |
| `ACH_FROG` | `frog` | Close call | Win a cup final with 2 saves at the edge | 100 |
| `ACH_HEDGEHOG` | `hedgehog` | Prickly | Win with 3 perfect blocks in one battle | 100 |
| `ACH_RACCOON` | `raccoon` | Three coats | Win a cup with another creature each round | 100 |
| `ACH_SNAIL` | `snail` | No hurry | Win 3 rounds in sudden death | 100 |
| `ACH_BAT` | `bat` | Night flight | Win 7 battles in sudden death | 100 |
| `ACH_ANYWHERE` | `anywhere` | Anywhere | One Lil Ripper: 3 to 0 on all six grounds | 100 |
| `ACH_DUMPLING` | `dumpling` | Who is that? | Win the Big or Top Cup with a new Lil Ripper | 100 |
| `ACH_DRAGON` | `dragon` | The last one | Fill the passport and win all three cups | 300 |

### CSV Reference
```csv
api_name,game_id,display_name,description,reward_coins
ACH_NOTODAY,notoday,"Not today","Make a perfect block",30
ACH_WALL,wall,"Brick wall","Make 50 perfect blocks",120
ACH_BOUNCER,bouncer,"Bouncer","Win 40 rounds by ring out",60
ACH_PIECES,pieces,"In pieces","Break 10 Lil Rippers",60
ACH_OUCH,ouch,"Ouch","Land a really big hit in 20 battles",50
ACH_HAIR,hair,"By a hair","Win with hardly any health left",50
ACH_NOTOVER,notover,"Not over","Win from 0 to 2 behind",80
ACH_CLEAN,clean,"Clean sheet","Win without giving a point",50
ACH_BEAT,beat,"On the beat","Rip perfectly 60 times",60
ACH_EVENT,event,"Main event","Use a full special",60
ACH_LOUD,loud,"Loud","Use your own move in 10 battles",40
ACH_BUDDIES,buddies,"Buddies","Become Buddies with a Lil Ripper",40
ACH_BEST,best,"Best friends","Become Best friends with a Lil Ripper",100
ACH_FAMILY,family,"Family","Become Family with a Lil Ripper",250
ACH_SHINY,shiny,"Shiny","Polish after 36 battles",50
ACH_DREAM,dream,"It came true","Make a dream come true",150
ACH_BRAVE,brave,"Up again","Lose 10 battles",50
ACH_TWO,two,"Company","Own two Lil Rippers",40
ACH_TINKER,tinker,"Tinkerer","Own 18 different parts",80
ACH_ZOO,zoo,"Full box","Own twelve kinds of Lil Ripper",400
ACH_PEOPLE,people,"Well met","Beat 12 different Big Rippers",80
ACH_CUP1,cup1,"First Cup","Win the First Cup",80
ACH_CUP2,cup2,"Big Cup","Win the Big Cup",150
ACH_CUP3,cup3,"Top Cup","Win the Top Cup",300
ACH_CHAMPION,champion,"World Champion Ripper","Win the World Championship",3000
ACH_HELLO,hello,"Hello","Finish an online battle",60
ACH_REGULAR,regular,"Regular","Finish 10 online battles",120
ACH_ALL,all,"Everybody","Own all 50 kinds of Lil Ripper",1000
ACH_FROG,frog,"Close call","Win a cup final with 2 saves at the edge",100
ACH_HEDGEHOG,hedgehog,"Prickly","Win with 3 perfect blocks in one battle",100
ACH_RACCOON,raccoon,"Three coats","Win a cup with another creature each round",100
ACH_SNAIL,snail,"No hurry","Win 3 rounds in sudden death",100
ACH_BAT,bat,"Night flight","Win 7 battles in sudden death",100
ACH_ANYWHERE,anywhere,"Anywhere","One Lil Ripper: 3 to 0 on all six grounds",100
ACH_DUMPLING,dumpling,"Who is that?","Win the Big or Top Cup with a new Lil Ripper",100
ACH_DRAGON,dragon,"The last one","Fill the passport and win all three cups",300
```

## 6. Uploading with SteamCMD
```sh
cd steam
npm run stage
npm run preflight
# On each target OS (or via steam/ci/steam-builds.yml):
npm run pack:win    # Windows x64
npm run pack:mac    # macOS Universal (arm64 + x64)
npm run dist:linux  # Linux x64 AppImage
steamcmd +login <builder_account> +run_app_build "$(pwd)/steampipe/app_build_480.vdf" +quit
```
