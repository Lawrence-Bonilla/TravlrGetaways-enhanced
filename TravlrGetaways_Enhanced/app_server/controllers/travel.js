const config = require('../../config');

const tripsEndpoint = `${config.apiBaseUrl}/api/trips`;
const options = {
  method: 'GET',
  headers: {
    Accept: 'application/json'
  }
};

/**
 * GET /travel
 * Server-rendered travel page that fetches trips from the API.
 */
const travel = async function (req, res, next) {
  try {
    const apiRes = await fetch(tripsEndpoint, options);
    const json = await apiRes.json();

    let message = null;
    let trips = json;

    if (!(json instanceof Array)) {
      message = 'API lookup error';
      trips = [];
    } else if (!json.length) {
      message = 'No trips exist in our database.';
    }

    return res.render('travel', { title: 'Travlr Getaways', trips, message });
  } catch (err) {
    return res.status(500).send(err.message);
  }
};

module.exports = {
  travel
};
