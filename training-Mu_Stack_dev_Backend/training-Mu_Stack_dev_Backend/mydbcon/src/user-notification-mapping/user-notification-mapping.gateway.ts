import { OnModuleInit } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';


@WebSocketGateway({ cors: true })
export class UserNotificationMappingGateway implements OnModuleInit {
  
  @WebSocketServer()
  server: Server;

  
  onModuleInit() {
    this.server.on('connection',(socket)=>{
      console.log(socket.id)
    console.log('Connected')})
  }

  sendNotificationToUser(userId: number, data: any) {
    
    console.log("Notification sent: ",data)
    // this.server.to(`user-${userId}`).emit('notification', data);
    this.server.emit('onMessage', {
      userId: userId,
      msg: 'new Message',
      content: data
    });
    console.log("Notification sent Successfully: ")
  }
}
