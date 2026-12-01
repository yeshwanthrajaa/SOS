const { dispatch } = require('../shared/dispatch');

exports.handler = (event) => dispatch(event, 'whatsapp');
