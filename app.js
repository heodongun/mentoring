const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const path = require('path');

// 앱 초기화
const app = express();
const port = process.env.PORT || 3000;

// EJS 템플릿 엔진 설정
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 미들웨어 설정
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB 연결 설정
dotenv.config();
let db;
const url = process.env.MONGO_URI;
new MongoClient(url).connect().then((client) => {
  console.log('DB 연결 성공');
  db = client.db('forum');
  
  // DB 연결 후 서버 시작
  app.listen(port, () => {
    console.log(`서버가 http://localhost:${port} 에서 실행 중입니다`);
  });
}).catch((err) => {
  console.log('DB 연결 실패:', err);
});

// 미들웨어: DB 객체 접근을 위한 등록
app.use((req, res, next) => {
  req.db = db;
  next();
});

// 라우트: 메인 페이지 (게시글 목록)
app.get('/', async (req, res) => {
  try {
    const posts = await db.collection('posts').find().sort({ date: -1 }).toArray();
    res.render('list', { posts });
  } catch (error) {
    console.error('게시글 목록 조회 오류:', error);
    res.status(500).send('서버 오류가 발생했습니다.');
  }
});

// 라우트: 글 작성 폼
app.get('/write', (req, res) => {
  res.render('write');
});

// 라우트: 글 저장 처리
app.post('/add', async (req, res) => {
  try {
    const { title, content } = req.body;
    const post = {
      title,
      content,
      date: new Date()
    };
    
    await db.collection('posts').insertOne(post);
    res.redirect('/');
  } catch (error) {
    console.error('게시글 저장 오류:', error);
    res.status(500).send('서버 오류가 발생했습니다.');
  }
});

// 라우트: 게시글 상세 보기
app.get('/detail/:id', async (req, res) => {
  try {
    const post = await db.collection('posts').findOne({ _id: new ObjectId(req.params.id) });
    
    if (!post) {
      return res.status(404).send('게시글을 찾을 수 없습니다.');
    }
    
    res.render('detail', { post });
  } catch (error) {
    console.error('게시글 상세 조회 오류:', error);
    res.status(500).send('서버 오류가 발생했습니다.');
  }
});

// 라우트: 수정 폼
app.get('/edit/:id', async (req, res) => {
  try {
    const post = await db.collection('posts').findOne({ _id: new ObjectId(req.params.id) });
    
    if (!post) {
      return res.status(404).send('게시글을 찾을 수 없습니다.');
    }
    
    res.render('edit', { post });
  } catch (error) {
    console.error('게시글 수정 폼 조회 오류:', error);
    res.status(500).send('서버 오류가 발생했습니다.');
  }
});

// 라우트: 수정 처리
app.post('/update/:id', async (req, res) => {
  try {
    const { title, content } = req.body;
    
    await db.collection('posts').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: { title, content } }
    );
    
    res.redirect('/detail/' + req.params.id);
  } catch (error) {
    console.error('게시글 수정 오류:', error);
    res.status(500).send('서버 오류가 발생했습니다.');
  }
});

// 라우트: 삭제 처리
app.post('/delete/:id', async (req, res) => {
  try {
    await db.collection('posts').deleteOne({ _id: new ObjectId(req.params.id) });
    res.redirect('/');
  } catch (error) {
    console.error('게시글 삭제 오류:', error);
    res.status(500).send('서버 오류가 발생했습니다.');
  }
});

// 404 처리
app.use((req, res) => {
  res.status(404).send('페이지를 찾을 수 없습니다.');
});