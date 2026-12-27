import {} from "piu/MC";

new Application(null, {
  skin: new Skin({ fill: "#aaaaaa" }),
  contents: [
    new Label(null, {
      left: 0,
      right: 0,
      top: 100,
      height: 28,
      style: new Style({
        font: "18px Gothic",
        color: "black",
        horizontal: "center",
      }),
      string: "Hello, World!",
    }),
  ],
});
