const prisma = require('../utils/prisma');

const getAllRewards = async (req, res) => {
  try {
    const rewards = await prisma.reward.findMany();
    res.json(rewards);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createReward = async (req, res) => {
  try {
    const { title, description, pointsCost, type, stock, provider } = req.body;
    const reward = await prisma.reward.create({
      data: { title, description, pointsCost, type, stock, provider },
    });
    res.status(201).json(reward);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateReward = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const reward = await prisma.reward.update({
      where: { id },
      data,
    });
    res.json(reward);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteReward = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.reward.delete({ where: { id } });
    res.json({ message: 'Reward deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAllRewards, createReward, updateReward, deleteReward };
