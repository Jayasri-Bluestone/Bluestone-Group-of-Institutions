const express = require('express');
const path = require('path');
const app = express();
const port = 8011;     // you can use any port

app.use(express.static(__dirname + '/dist'));     //__dir and not _dir


/**
  * @issue: To avoid cannot get / in production 
	* 
	* @sol: Use wild card to redirect all the call from client to hit the index.html
	*				which will load all react bundle for all request
	*/
app.get('*', (req, res) => {
	res.sendFile(path.resolve(__dirname + '/dist', 'index.html'));
});

// app.listen(port);
// console.log('***Welcome***APP is now running on:' + port)

app.listen(8011, '0.0.0.0', () => {
	console.log('***Welcome*** App is now running on:' + port)
});