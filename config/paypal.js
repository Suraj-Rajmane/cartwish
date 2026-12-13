const axios = require("axios");

const paypal = {
  clientId: process.env.PAYPAL_CLIENT_ID,
  clientSecret: process.env.PAYPAL_CLIENT_SECRET,
  baseUrl: process.env.PAYPAL_BASE_URL,
};

const getAccessToken = async () => {
  let response;
  try {
    response = await axios.post(
      `${paypal.baseUrl}/v1/oauth2/token`,
      "grant_type=client_credentials",
      {
        auth: {
          username: paypal.clientId,
          password: paypal.clientSecret,
        },
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    );
  } catch (error) {
    console.log("Error in fetching access token", error.message);
  }

  return response.data.access_token;
};

module.exports = {
  paypal,
  getAccessToken,
};
