const express = require('express')
const app = express()
const cors = require('cors')
const port = 3000 || process.env.PORT;
const admin = require('firebase-admin')
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()


app.use(cors())
app.use(express.json())


var serviceAccount = require("./volunteer-management-project-firebase-admin.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const verifyToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send('Unauthorized Access');
    }

    const idToken = authHeader.split(' ')[1];

    try {
        const decoded = await admin.auth().verifyIdToken(idToken);
        req.decoded = decoded;
        next();
    } catch (err) {
        return res.status(401).send('Unauthorized token');
    }
};

const verifyEmail = (req, res, next) => {
    if (req.decoded.email !== req.query.email) {
        return res.status(401).send('Unauthorized Token')
    }
    next()
}

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.9lzg8ht.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;


const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        // await client.connect();
        const database = client.db('Volunteer-data-collection')
        const postCollection = database.collection('volunteer-need-posts')
        const volunteerCollection = database.collection('volunteer-collection')

        app.get('/posts', async (req, res) => {
            const limitParams = req.query.limit;
            const search = req.query.search;
            const query = {}
            if (search) {
                query.postTitle = { $regex: search, $options: 'i' };
            }


            const limit = parseInt(limitParams)
            const result = await postCollection.find(query).sort({ deadline: 1 }).limit(limit).toArray()
            res.send(result)
        })
        app.get('/post', verifyToken, verifyEmail, async (req, res) => {
            const email = req.query.email
            const query = {
                "organizerInfo.email": email
            };
            const result = await postCollection.find(query).toArray()
            res.send(result)
        })

        app.get('/posts/:id', async (req, res) => {
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await postCollection.findOne(query)
            res.send(result)
        })

        app.get('/myApplication', verifyToken, verifyEmail, async (req, res) => {
            const email = req.query.email;
            const query = { volunteerEmail: email }
            const result = await volunteerCollection.find(query).toArray()
            console.log(result);
            res.send(result)
        })

        app.post('/posts', verifyToken, async (req, res) => {
            const data = req.body.data
            const result = await postCollection.insertOne(data)
            res.send(result)
        })

        app.post('/volunteer', async (req, res) => {
            const data = req.body.formObj;
            const result = await volunteerCollection.insertOne(data)
            res.send(result)
        })

        app.patch('/posts/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            console.log(query);
            const volunteerDecrement = { $inc: { volunteersNeeded: -1 } }
            const result = await postCollection.updateOne(query, volunteerDecrement)
            res.send(result)
        })

        app.patch('/updatePosts/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const data = req.body
            const update = {
                $set: data
            }
            const result = await postCollection.updateOne(query, update)
            res.send(result)
        })

        app.delete('/posts/:id', async (req, res) => {
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await postCollection.deleteOne(query)
            res.send(result)
        })

        app.delete('/volunteer/:id', async (req, res) => {
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await volunteerCollection.deleteOne(query)
            res.send(result)
        })

        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {

        // await client.close();
    }
}
run().catch(console.dir);

app.get('/', (req, res) => {
    res.send('Hello World!')
})

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})
