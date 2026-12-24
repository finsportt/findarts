# Findarts

A 501 darts game for the browser: one or two players, bots, legs and sets, an English referee, a crowd and an optional camera that reads the darts from the board.

It is a plain web page without a server and runs on GitHub Pages as is.

## Phone camera

The phone and the game are connected with a six-digit code. The picture is processed on the phone and never sent anywhere: only the dart positions travel between the devices. The devices find each other through the [PeerJS](https://peerjs.com) service.

## Sounds and libraries

- Crowd noise and the songs West Ham and Seven Nation: Pixabay (freesound_community 51512 and 77370, morganfilm 638413), Pixabay Content License
- Crowd songs 1–7 and the closing song: own recordings from the stands of a darts match
- The referee's voice is AI-generated (Supertonic 3).
- [PeerJS](https://github.com/peers/peerjs) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), MIT License
