import { io } from 'socket.io-client';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addNotification } from '../../redux/notificationSlice'; // adjust path
import PropTypes from 'prop-types';

const socket = io('http://localhost:3000'); // replace with your backend host

const NotificationSocketHandler = ({ userId }) => {
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);

  useEffect(() => {
    if (!userId) return;

    socket.on('connect',()=>{
      console.log('Connected')
    })

    socket.on('onMessage',(data)=>{
      if(+data.userId==authState?.user.userID)
      dispatch(addNotification(data.content))
      console.log("onMessage event received!")
      console.log(data)
    })

    return()=>{
      console.log('Unregestering Events...')
      socket.off('connect')
      socket.off('onMessage')
    }
  }, [userId]);

  return null; // this is a hook-only component, it doesn't render anything
};


NotificationSocketHandler.propTypes = {
    userId: PropTypes.number.isRequired
};
export default NotificationSocketHandler;
