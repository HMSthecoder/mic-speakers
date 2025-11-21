import "./App.css";
import io from "socket.io-client";
import {useEffect} from "react";
const socket = io.connect("http://localhost:3001");


function App(){
    const sendMessage = () => {
        socket.emit("send_message", {message: "Hello from client!"});
        console.log("Message sent to server");
        
    };
    useEffect(() => {
        socket.on("receive_message", (data) => {
            alert("Message received from server: " + data.message);
        });
    });


return (
    <div className="App">
        <h1>Audio Recorder</h1>
        <input placeholder="Enter message" />
        <button onClick={sendMessage}>Send Message</button>
    </div>
);
}
export default App;
