const crypto = require('crypto');

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    const API_KEY = 'Y7X7ExEnHM31QX6MLqS9aZUVEGHWDMEM';
    const SECRET_KEY = 'enTM0fHbmUM0xrE3yCftBFDKiJ98cQB0';
    const BASE_URL = 'https://api.iyzipay.com';

    try {
        const body = JSON.parse(event.body);
        const { cart, buyer } = body;

        if (!cart || cart.length === 0) {
            return { statusCode: 400, body: JSON.stringify({ error: 'Sepet boş' }) };
        }

        const conversationId = 'ORDER-' + Date.now();
        const price = cart.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2);

        const request = {
            locale: 'tr',
            conversationId,
            price,
            paidPrice: price,
            currency: 'TRY',
            basketId: conversationId,
            paymentGroup: 'PRODUCT',
            callbackUrl: 'https://www.annedunyasielazig.com.tr/odeme-sonuc.html',
            enabledInstallments: [1, 2, 3, 6, 9, 12],
            buyer: {
                id: 'BY' + Date.now(),
                name: buyer.name || 'Müşteri',
                surname: buyer.surname || 'Soyad',
                gsmNumber: buyer.phone || '+905000000000',
                email: buyer.email || 'musteri@example.com',
                identityNumber: '11111111111',
                registrationAddress: buyer.address || 'Elazığ',
                ip: event.headers['x-forwarded-for'] || '85.34.78.112',
                city: 'Elazığ',
                country: 'Turkey'
            },
            shippingAddress: {
                contactName: (buyer.name || 'Müşteri') + ' ' + (buyer.surname || ''),
                city: 'Elazığ',
                country: 'Turkey',
                address: buyer.address || 'Elazığ Merkez'
            },
            billingAddress: {
                contactName: (buyer.name || 'Müşteri') + ' ' + (buyer.surname || ''),
                city: 'Elazığ',
                country: 'Turkey',
                address: buyer.address || 'Elazığ Merkez'
            },
            basketItems: cart.map((item) => ({
                id: 'BI' + item.id,
                name: item.name,
                category1: 'Eşarp',
                itemType: 'PHYSICAL',
                price: (item.price * item.quantity).toFixed(2)
            }))
        };

        const randomString = crypto.randomBytes(8).toString('hex');
        const dataToEncrypt = randomString + JSON.stringify(request);
        const hash = crypto.createHmac('sha256', SECRET_KEY).update(dataToEncrypt).digest('base64');
        const authorization = 'IYZWS ' + API_KEY + ':' + hash;

        const response = await fetch(BASE_URL + '/payment/iyzipos/checkoutform/initialize/auth/ecom', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authorization,
                'x-iyzi-rnd': randomString
            },
            body: JSON.stringify(request)
        });

        const result = await response.json();

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(result)
        };
    } catch (err) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: err.message })
        };
    }
};
// deploy
