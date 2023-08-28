const express = require("express");
const multer = require("multer");
const multerS3 = require('multer-s3');
const path = require("path");
const fs = require("fs");
const util = require("util");
const unlinkFile = util.promisify(fs.unlink);
const mysql  = require("mysql")
const formidable = require("formidable")
const mv = require("mv");
const { uploadFile, getFileStream } = require('./s3')
require('dotenv').config()



const port = process.env.PORT || 3000;

const app = express();

app.use(express.json())

app.use(express.urlencoded({extended: false}))

// For setting template engine
app.set("view engine", "ejs");

// For accessing public folder
app.use(express.static("public"));

let connection; 

if (process.env.JAWSDB_URL) {
  connection = mysql.createConnection(process.env.JAWSDB_URL);
}else{

connection.connect();
const connection = mysql.createPool({
  host:"oliadkuxrl9xdugh.chr7pe7iynqr.eu-west-1.rds.amazonaws.com",
  user:"g212ufn03hkko6fd",
  password:"v9oysl5m1dktgs9m",
  database:"l2j6kjgardnpobwo"
})
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    console.log("BODY",req.params);
    const username = req.params.u ? req.params.u : ""
  
    const date = new Date().toLocaleDateString()
    cb(null, "./public/uploads/"+username+"-"+date);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    const newFilename =
      formatDate(new Date(), "DD-MM-YYYY") +
      "_" +
      uniqueSuffix +
      path.extname(file.originalname);
    cb(null, newFilename);
  },
});

function checkFileType(file, cb){
  const filetypes = /jpeg|png|jpg|gif/
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase())
  const mimetype = filetypes.test(file.mimetype)

  if(mimetype && extname){
    return cb(null,true)
  } else {
    cb("Please upload images only")
  }
}

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10000000  },
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb)
  }
}).any()

const s3 = new AWS.S3();

const uploadToS3 = multer({
  storage: multerS3({
    s3: s3,
    bucket: 'wena',
    acl: 'public-read',
    metadata: function (req, file, cb) {
      cb(null, {fieldName: file.fieldname});
    },
    key: function (req, file, cb) {
      cb(null, Date.now().toString())
    }
  })
});


app.get("/", (req, res) => {
  let images = []
  fs.readdir("./public/uploads/", (err, files) => {
    if(!err){
      files.forEach(file => {
        images.push(file);
      })
      res.render("index", { images: images})
    } else {
      console.log(err)
    }
  });  
})


app.get("/dashboard", (req, res) => {
 
    const sql = "SELECT * FROM mails"
    connection.query(sql,(err,data)=>{
      if(err){
        console.log(err);
        res.status(500).send(err)
      }

      if(data){

        res.render("dashboard",{mails:data})

      }


    })

})

// app.post("/upload", (req, res) => {
//   upload(req, res, (err) => {

//     if(err){
//       console.log(err);
//       res.status(400).send(err)
//     }
//     res.status(200).send()


//     // if(!err && req.files != "") { 
//     //   res.status(200).send()
//     // } else if (!err && req.files == ""){
//     //   res.statusMessage = "Please select an image to upload";
//     //   res.status(400).end()
//     // } else {
//     //   res.statusMessage = (err === "Please upload images only" ? err : "Photo exceeds limit of 10MB") ;
//     //   res.status(400).end()
//     // }
//   })  
// })


app.post("/upload", (req, res) => {

  
  const form = new formidable.IncomingForm()

  form.parse(req,(err,fields,files)=>{
    if(err){
      console.log(err);
      return
    }

app.post('/upload', uploadToS3.array('images', 10), (req, res, next) => {
  res.send('Successfully uploaded ' + req.files.length + ' files!')
});


    console.log(fields);

    const username = fields.username ? fields.username : ""
    const mobile = fields.mobile ? fields.mobile : ""
    const comments = fields.comments ? fields.comments : ""

    const service1 = fields.service1 ? fields.service1 : ""
    const service2 = fields.service2 ? fields.service2 : ""
    const service3 = fields.service3 ? fields.service3 : ""
    const service4 = fields.service4 ? fields.service4 : ""
    
     const imgspath = "./public/uploads/"+username+"-"+getFullDate()+"-"+Math.round(Math.random() * 1E9)+"/"

 if(!fs.existsSync(imgspath)){
  fs.mkdirSync(imgspath,{recursive:true});
    }


    let images = []

    Object.keys(files).forEach((ele,i)=>{

      console.log( path.extname(  files[ele][0]["originalFilename"]));

      if( path.extname(  files[ele][0]["originalFilename"]) == ".jpg" ||  path.extname(  files[ele][0]["originalFilename"]) == ".jpeg" ||  path.extname(  files[ele][0]["originalFilename"]) == ".png" ||  path.extname(  files[ele][0]["originalFilename"]) == ".gif"){

  

        console.log("size",files[ele][0]["size"]);

        if(files[ele][0]["size"] <= 10000000){

          const oldPath = files[ele][0]["filepath"]
          const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
          const newPath =
          imgspath+
            formatDate(new Date(), "DD-MM-YYYY") +
            "_" +
            uniqueSuffix +
            path.extname(  files[ele][0]["originalFilename"]);


          mv(oldPath,newPath,(err)=>{
            if(err){
              console.log(err);
              return
            }   
            images.push(newPath.split("uploads")[1])
            console.log(i,( Object.keys(files).length));
            if(i == ( Object.keys(files).length - 1)){
              console.log("images",images);
      
              const sql = "INSERT INTO mails(username,phone,comments,service1,service2,service3,service4,images,date) VALUES (?,?,?,?,?,?,?,?,?)"
      
              connection.query(sql,[username,mobile,comments,service1 == "true" ? 1 : 0,service2  == "true" ? 1 : 0,service3  == "true" ? 1 : 0,service4  == "true" ? 1 : 0,JSON.stringify(images),getFullDate()],(err,data)=>{
                if(err){
                  console.log(err);
                  res.status(500).send(err)
                }
      
                if(data){
      
                  res.json({message:"sent"})
      
                }
              })
            }
          })

        }else{
            res.statusMessage = (err === "Please upload images only" ? err : "Photo exceeds limit of 10MB") ;
            res.status(400).end()
         }
   
     }else{
      res.status(400).send({message:"wrong format"})
     }
    })
  })
  })

app.put("/delete", (req, res) => {
  const deleteImages = req.body.deleteImages

  if(deleteImages == ""){
    res.statusMessage = "Please select an image to delete";
    res.status(400).end()
  } else {
    deleteImages.forEach( image => {
      unlinkFile("./public/uploads/" + image);
    })
    res.statusMessage = "Succesfully deleted";
    res.status(200).end()
  }
})


app.post("/login",(req,res)=>{


  const username = req.body.username ?  req.body.username : ""
  const password = req.body.password ?  req.body.password : ""


  if(username == "dashboard"){
    if(password == ".jPk7M7YaKN4LF7"){

      res.json({message:"logged in"})

    }else{
      res.status(401).json({"message":"wrong password or username"})
    }
  }else{
    res.status(401).json({"message":"wrong password or username"})
  }



})



// Function to format date to DD-MM-YYYY format
function formatDate(date, format) {
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear().toString();
  format = format.replace("DD", day).replace("MM", month).replace("YYYY", year);
  return format;
}

// Run server
app.listen(port, () => {
  console.log(`Server started on port ${port}`);
});


function getFullDate(){
  let dateObj = new Date();
let month = dateObj.getUTCMonth() + 1; //months from 1-12
let day = dateObj.getUTCDate();
let year = dateObj.getUTCFullYear();

newdate =day+"-"+month+"-"+ year;

return newdate
}