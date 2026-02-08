import React, { useEffect, useState } from 'react';
import io from 'socket.io-client';
import axios from 'axios';

const SOCKET_ENDPOINT = process.env.REACT_APP_SOCKET_ENDPOINT || 'http://localhost:5000';

const ArgumentList = ({ items }) => {
  const [argumentList, setArgumentList] = useState(items || []);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    setArgumentList(items || []);
  }, [items]);

  useEffect(() => {
    const newSocket = io(SOCKET_ENDPOINT);
    setSocket(newSocket);
    newSocket.on('vote', (data) => {
      setArgumentList(prevArguments => prevArguments.map(arg => {
        if (arg._id === data.id) {
          return { ...arg, votes: data.votes };
        } else {
          return arg;
        }
      }));
    });

    return () => newSocket.close();
  }, []);

  const handleVote = async (argumentId) => {
    try {
      await axios.post(`/api/arguments/vote/${argumentId}`);
    } catch (error) {
      console.error('Error sending vote:', error);
    }
  };

  return (
    <div>
      {argumentList.map((arg) => (
        <div key={arg._id || arg.id}>
          <p>{arg.content}</p>
          <button onClick={() => handleVote(arg._id || arg.id)}>Vote ({arg.votes || 0})</button>
        </div>
      ))}
    </div>
  );
};

export default ArgumentList;
