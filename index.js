const express = require('express')
const app = express()
const cors = require('cors')
const port = 3000 || process.env.PORT;
const { MongoClient, ServerApiVersion } = require('mongodb');
require('dotenv').config()


app.use(cors())
app.use(express.json())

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
        await client.connect();
        const database = client.db('Volunteer-data-collection')
        const postCollection = database.collection('volunteer-need-posts')

        app.get('/posts', async (req, res) => {
            const limitParams = req.query.limit;
            const limit = parseInt(limitParams)
            const result = await postCollection.find().sort({ deadline: 1 }).limit(limit).toArray()
            res.send(result)
        })

        app.post('/posts', async (req, res) => {
            const data = req.body.formObj
            console.log(data);
            // const result = await postCollection.insertOne(data)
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
