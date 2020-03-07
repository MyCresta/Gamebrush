var express = require('express');
var app = express();
var server = require('http').Server(app);
var io = require('socket.io').listen(server);

var players = {};
var star = {
	x: Math.floor(Math.random() * 1500) + 50,
	y: Math.floor(Math.random() * 1500) + 50
};
var scores = {
	blue: 0,
	red: 0,
	green: 0,
	purple: 0
};

app.use(express.static(__dirname + '/public'));
 
app.get('/', function (req, res) {
	res.sendFile(__dirname + '/index.html');
});

io.on('connection', function (socket) {
	console.log('a user connected');
	// create a new player and add it to our players object
	players[socket.id] = {
		x: Math.floor(Math.random() * 1500) + 50,
		y: Math.floor(Math.random() * 1500) + 50,
		playerId: socket.id,
		team: Math.floor(Math.random() * 4)
	};
	// send the players object to the new player
	socket.emit('currentPlayers', players);
	// send the star object to the new player
	socket.emit('starLocation', star);
	// send the current scores
	socket.emit('scoreUpdate', scores);
	// update all other players of the new player
	socket.broadcast.emit('newPlayer', players[socket.id]);
	socket.on('disconnect', function () {
		console.log('user disconnected');
		// remove this player from our players object
		delete players[socket.id];
		// emit a message to all players to remove this player
		io.emit('disconnect', socket.id);
	});
	// when a player moves, update the player data
	socket.on('playerMovement', (movementData) => {
		players[socket.id].x = movementData.x;
		players[socket.id].y = movementData.y;
		// emit a message to all players about the player that moved
		socket.broadcast.emit('playerMoved', players[socket.id]);
	});
	socket.on('fireBullet', (movementData) => {
		players[socket.id].x = movementData.x;
		players[socket.id].y = movementData.y;
		players[socket.id].angle = movementData.angle;
		socket.broadcast.emit('bulletFired', players[socket.id]);
	});
	socket.on('starCollected', () => {
		switch (players[socket.id].team) {
			case 0:
				scores.blue += 10;
				break;
			case 1:
				scores.red += 10;
				break;
			case 2:
				scores.green += 10;
				break;
			case 3:
				scores.purple += 10;
				break;
		}
		star.x = Math.floor(Math.random() * 1500) + 50;
		star.y = Math.floor(Math.random() * 1500) + 50;
		io.emit('starLocation', star);
		io.emit('scoreUpdate', scores);
	});
	socket.on('playerHit', () => {
		switch (players[socket.id].team) {
			case 0:
				scores.blue += 1;
				break;
			case 1:
				scores.red += 1;
				break;
			case 2:
				scores.green += 1;
				break;
			case 3:
				scores.purple += 1;
				break;
		}
		io.emit('scoreUpdate', scores);
	});
	socket.on('refresh', () => {
		io.emit('refreshClient');
	});
});
server.listen(8081, function () {
	console.log(`Listening on ${server.address().port}`);
});