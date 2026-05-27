const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const swaggerUi = require("swagger-ui-express");
const { Command } = require("commander");

const program = new Command();

program
  .requiredOption("-h, --host <host>")
  .requiredOption("-p, --port <port>")
  .requiredOption("-c, --cache <path>");

program.parse();

const options = program.opts();

if (!fs.existsSync(options.cache)) {
  fs.mkdirSync(options.cache, { recursive: true });
}

if (!fs.existsSync("./uploads")) {
  fs.mkdirSync("./uploads");
}

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const upload = multer({
  dest: "uploads/"
});

let inventory = [];
let nextId = 1;

function getItem(id) {
  return inventory.find(
    (item) => item.id === Number(id)
  );
}

app.get("/RegisterForm.html", (req, res) => {
  res.sendFile(
    path.join(__dirname, "RegisterForm.html")
  );
});

app.get("/SearchForm.html", (req, res) => {
  res.sendFile(
    path.join(__dirname, "SearchForm.html")
  );
});

app.post(
  "/register",
  upload.single("photo"),
  (req, res) => {
    const { inventory_name, description } =
      req.body;

    if (!inventory_name) {
      return res.sendStatus(400);
    }

    const item = {
      id: nextId++,
      inventory_name,
      description: description || "",
      photo: req.file
        ? req.file.filename
        : null
    };

    inventory.push(item);

    res.status(201).json(item);
  }
);

app.get("/inventory", (req, res) => {
  const result = inventory.map((item) => ({
    ...item,
    photo_url: item.photo
      ? `/inventory/${item.id}/photo`
      : null
  }));

  res.json(result);
});

app.get("/inventory/:id", (req, res) => {
  const item = getItem(req.params.id);

  if (!item) {
    return res.sendStatus(404);
  }

  res.json({
    ...item,
    photo_url: item.photo
      ? `/inventory/${item.id}/photo`
      : null
  });
});

app.put("/inventory/:id", (req, res) => {
  const item = getItem(req.params.id);

  if (!item) {
    return res.sendStatus(404);
  }

  if (req.body.inventory_name) {
    item.inventory_name =
      req.body.inventory_name;
  }

  if (req.body.description) {
    item.description =
      req.body.description;
  }

  res.json(item);
});

app.get(
  "/inventory/:id/photo",
  (req, res) => {
    const item = getItem(req.params.id);

    if (!item || !item.photo) {
      return res.sendStatus(404);
    }

    res.type("image/jpeg");

    res.sendFile(
      path.join(
        __dirname,
        "uploads",
        item.photo
      )
    );
  }
);

app.put(
  "/inventory/:id/photo",
  upload.single("photo"),
  (req, res) => {
    const item = getItem(req.params.id);

    if (!item) {
      return res.sendStatus(404);
    }

    if (req.file) {
      item.photo =
        req.file.filename;
    }

    res.json(item);
  }
);

app.delete(
  "/inventory/:id",
  (req, res) => {
    const index =
      inventory.findIndex(
        (item) =>
          item.id ===
          Number(req.params.id)
      );

    if (index === -1) {
      return res.sendStatus(404);
    }

    inventory.splice(index, 1);

    res.sendStatus(200);
  }
);

app.post("/search", (req, res) => {
  const item = getItem(req.body.id);

  if (!item) {
    return res.sendStatus(404);
  }

  let description =
    item.description;

  if (
    req.body.has_photo === "true" &&
    item.photo
  ) {
    description +=
      ` Photo: /inventory/${item.id}/photo`;
  }

  res.json({
    id: item.id,
    inventory_name:
      item.inventory_name,
    description
  });
});

const swaggerDoc =
  require("./swagger.json");

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerDoc)
);

app.use((req, res) => {
  res.sendStatus(405);
});

app.listen(
  options.port,
  options.host,
  () => {
    console.log(
      `Server started: http://${options.host}:${options.port}`
    );
  }
);