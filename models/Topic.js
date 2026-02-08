const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  scope: {
    type: String,
    enum: ['global', 'national', 'local'],
    required: true
  },
  arguments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Argument' }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Topic = mongoose.model('Topic', topicSchema);

module.exports = Topic;
